# -*- coding: utf-8 -*-
"""
Created on Sun Jul 27 00:04:20 2025

@author: Jocelyn
"""

from flask import Flask, render_template, redirect, url_for, request, jsonify
import webbrowser
import threading
import os
from taxCalc import calculate_tax
from calc_deduct_loan_interest import calculate_loan
from calc_salt_cap import salt_cap_obbba    
from calc_deduct_prop_tax import calculate_prop_tax_deduction
from calc_deduct_pmi import pmi_deduction


# Initialize Flask application
app = Flask(__name__)

# Global dictionary to store tax and loan data
tax_data = {}
loan_deduct_interest = {}

@app.route('/')
def home():
    return render_template('frontPage.html')

@app.route('/firstTimeHB', methods=['GET','POST'])
def firstTimeHB():
    return render_template('firstTimeHB.html')

# The following Function is used for First Time Home Buyer form Submission
@app.route('/submit', methods=['GET','POST']) 
def submit():
    # Use .get() with default None, and only convert to float if value is present
    tax_data['fileStatus'] = request.form.get('fileStatus')
    tax_data['itemize_Flag'] = request.form.get('itemize_Flag')
    if tax_data['itemize_Flag'] == "YES":
        tax_data['amt_Flag'] = request.form.get('AMT_Flag')
        if tax_data['amt_Flag'] == "YES":
            tax_data['amt_Income'] = float(request.form.get('AMT_Income'))  
            tax_data['amt'] = float(request.form.get('AMT'))
        elif tax_data['amt_Flag'] == "NO":
            tax_data['agi'] = float(request.form.get('agi'))
            tax_data['fed_Taxable_Income'] = float(request.form.get('fed_Taxable_Income'))
            tax_data['fed_Income_Tax'] = float(request.form.get('fed_income_tax'))
            tax_data['state_local_income_tax'] = float(request.form.get('state_income_tax'))
            tax_data['state_PersonalProp_Tax'] = float(request.form.get('state_PersonalProp_Tax'))
            tax_data['other_salt'] = tax_data['state_local_income_tax'] + tax_data['state_PersonalProp_Tax'] 

    elif tax_data['itemize_Flag'] == "NO":
        tax_data['agi'] = float(request.form.get('agi'))
        tax_data['fed_Taxable_Income'] = float(request.form.get('fed_Taxable_Income'))
        tax_data['fed_Income_Tax'] = float(request.form.get('fed_income_tax'))
        tax_data['state_local_income_tax'] = float(request.form.get('state_income_tax'))
        tax_data['state_PersonalProp_Tax'] = float(request.form.get('state_PersonalProp_Tax'))
        tax_data['other_Deductions'] = float(request.form.get('other_Deductions'))
        tax_data['other_salt'] = tax_data['state_local_income_tax'] + tax_data['state_PersonalProp_Tax'] 

    # # Save to global dictionary only if value is provided
    # if fileStatus:
    #     tax_data['fileStatus'] = fileStatus
    # if amt_Income:
    #     try:
    #         tax_data['amt_Income'] = float(amt_Income)
    #     except ValueError:
    #         pass
    # if amt:
    #     try:
    #         tax_data['amt'] = float(amt)
    #     except ValueError:
    #         pass
    # if agi:
    #     try:
    #         tax_data['agi'] = float(agi)
    #     except ValueError:
    #         pass
    # if fed_Taxable_Income:
    #     try:
    #         tax_data['fed_Taxable_Income'] = float(fed_Taxable_Income)
    #     except ValueError:
    #         pass
    # if fed_Income_Tax:
    #     try:
    #         tax_data['fed_Income_Tax'] = float(fed_Income_Tax)
    #     except ValueError:
    #         pass
    # if state_local_income_tax:
    #     try:
    #         tax_data['state_local_income_tax'] = float(state_local_income_tax)
    #     except ValueError:
    #         pass
    # if state_PersonalProp_Tax:
    #     try:
    #         tax_data['state_PersonalProp_Tax'] = float(state_PersonalProp_Tax)
    #     except ValueError:
    #         pass
    # if other_Deductions:
    #     try:
    #         tax_data['other_Deductions'] = float(other_Deductions)
    #     except ValueError:
    #         pass
    # if itemize_Flag:
    #     tax_data['itemize_Flag'] = itemize_Flag
    # if amt_Flag:
    #     tax_data['amt_Flag'] = amt_Flag
    

    # Calculate other_salt only if both components are available
    state_local_income_tax = tax_data.get('state_local_income_tax', 0) 
    state_PersonalProp_Tax = tax_data.get('state_PersonalProp_Tax', 0)
    tax_data['other_salt'] = state_local_income_tax + state_PersonalProp_Tax 

    # global tax_data
    # tax_data['fileStatus'] = request.form.get('fileStatus')
    # tax_data['itemize_Flag'] = request.form.get('itemize_Flag')
    # tax_data['AMT_Flag'] = request.form.get('AMT_Flag')
    # tax_data['AMT_Income'] = request.form.get('AMT_Income')
    # tax_data['AMT'] = request.form.get('AMT')
    # tax_data['agi'] = request.form.get('agi')
    # tax_data['fed_Taxable_Income'] = request.form.get('fed_Taxable_Income')
    # tax_data['state_income_tax'] = request.form.get('state_income_tax')
    # tax_data['state_PersonalProp_Tax'] = request.form.get('state_PersonalProp_Tax')
    # tax_data['fed_income_tax'] = request.form.get('fed_income_tax')
    # tax_data['other_Deductions'] = request.form.get('other_Deductions')
    print("filing status: ", tax_data['fileStatus'])
    #print("federal taxable Income: ", tax_data['fed_Taxable_Income'])
    print("Itemize Flag: ", tax_data['itemize_Flag'])
    print("State & Local Income Tax: ", tax_data['state_local_income_tax'])
    print("State Personal Property Tax: ", tax_data['state_PersonalProp_Tax'])   

    #tax_data['taxes_due'] = calculate_tax(tax_data['fed_Taxable_Income'], tax_data['fileStatus'])
    
    return redirect(url_for('loan_form'))

# The following Function is used for Loan Form Calculation
@app.route("/calculate", methods=["POST"])
def calculate():
    data = request.form
    loan_deduct_interest = calculate_loan(
        float(data["loan_amount"]),
        float(data["rate"]),
        int(data["term"]),
        float(data["pmi"]),
        tax_data['fileStatus']
    )
    print("propety taxes: ", data["prop_tax"])
    tax_data['salt_cap'] = salt_cap_obbba(tax_data['agi'], tax_data['fileStatus'], 2025) # Note: ASSUMES AGI IS MAGI!!
    tax_data['deductible_prop_tax'] = calculate_prop_tax_deduction(float(data["prop_tax"]),tax_data['salt_cap'], tax_data['other_salt'])
    
    print(f"SALT cap for {tax_data['fileStatus']} filer with ${tax_data['agi']} MAGI: ${tax_data['salt_cap']}")
    print(f"Deductible property tax: ${tax_data['deductible_prop_tax']}")
    print(f"Tax due for {tax_data['fileStatus']} filer with ${tax_data['fed_Taxable_Income']} income: ${tax_data['taxes_due']}")
    return render_template('results_simple.html', tax_data=tax_data)
    #return redirect(url_for('results_simple'))

@app.route('/secondHome')
def secondHome():
    return render_template('secondHome.html')

@app.route('/replacementHome')
def replacementHome():
    return render_template('replacementHome.html')

@app.route('/loan_form', methods=['GET','POST'])
def loan_form():
    return render_template('loan_form.html')



# print(fileStatus)  # Removed because fileStatus is not defined in global scope
# Make fileStatus available outside 'process' by storing it in a global variable
# fileStatus_global = None
# fed_Taxable_Income_global = None

# @app.route('/process', methods=['POST'])
# def process():
#     global fileStatus_global, fed_Taxable_Income_global
#     fileStatus_global = request.form.get('fileStatus')
#     fed_Taxable_Income_global = request.form.get('fed_Taxable_Income')
#     # print('filing status:', fileStatus_global)
#     # print('Taxab Income:', fed_Taxable_Income_global)
#     return (fileStatus_global, fed_Taxable_Income_global)

#     # The following logic is unreachable due to return above.
#     # If you want to redirect, remove the return above and use this logic.
#     # if firstTimeHB == "Yes":
#     #     return redirect(url_for("secondHome"))
#     # else:
#     #     return redirect(url_for("replacementHome"))

# print('fileStatus_global:', fileStatus_global)











# def form():
#     if request.method == 'POST':
#         # Get values from form
#         fed_Taxable_Income = request.form.get('fed_Taxable_Income')
#         num2 = request.form.get('num2')
#         fileStatus = request.form.get('fileStatus')
#         itemize_Flag = request.form.get('itemize_Flag')
#         if not fed_Taxable_Income or not num2 or not fileStatus or not itemize_Flag:
#             error = "Please fill out all fields."
#         else:
#             return f"""
#                 <h2>Form Submitted!</h2>
#                 <p>Amount: {fed_Taxable_Income}</p>
#                 <p>Quantity: {num2}</p>
#                 <p>Category: {fileStatus}</p>
#                 <p>Priority: {itemize_Flag}</p>
#                 <a href='/'>Go back</a>
#             """
#     return render_template('form.html')

# @app.route('/calculate', methods=['POST'])
# def calculate():
  #  data = request.get_json()

    # Extract inputs (make sure to validate in production!)
   # a = float(data.get('a', 0))
   # b = float(data.get('b', 0))

    # Example calculation: sum
    #result = a + b

    # return jsonify({'result': result})
def open_browser():
    webbrowser.open_new("http://127.0.0.1:5000/")

if __name__ == '__main__':
    if os.environ.get('WERKZEUG_RUN_MAIN') == 'true':
        threading.Timer(1.25, open_browser).start()
    app.run(debug=True)