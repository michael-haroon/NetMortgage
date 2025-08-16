# -*- coding: utf-8 -*-
"""
Created on Sun Jul 27 00:04:20 2025

@author: Jocelyn
"""

from flask import Flask, render_template, redirect, url_for, request, jsonify
import webbrowser
import threading
from taxCalc import calculate_tax

# Initialize Flask application
app = Flask(__name__)

# Global dictionary to store tax data
tax_data = {}


@app.route('/')
def home():
    return render_template('frontPage.html')

@app.route('/firstTimeHB', methods=['GET','POST'])
def firstTimeHB():
    return render_template('firstTimeHB.html')

@app.route('/submit', methods=['GET','POST'])
def submit():
    fileStatus = request.form.get('fileStatus')
    fed_Taxable_Income = float(request.form.get('fed_Taxable_Income'))
    itemize_Flag = request.form.get('itemize_Flag')
    state_local_income_tax = float(request.form.get('state_income_tax'))
    state_PersonalProp_Tax = float(request.form.get('state_PersonalProp_Tax'))

    # Save to global dictionary
    tax_data['fileStatus'] = fileStatus
    tax_data['fed_Taxable_Income'] = fed_Taxable_Income
    tax_data['itemize_Flag'] = itemize_Flag
    tax_data['state_local_income_tax'] = state_local_income_tax
    tax_data['state_PersonalProp_Tax'] = state_PersonalProp_Tax 
    
    print("filing status: ", tax_data['fileStatus'])
    print("federal taxable Income: ", tax_data['fed_Taxable_Income'])
    print("Itemize Flag: ", tax_data['itemize_Flag'])
    print("State & Local Income Tax: ", tax_data['state_local_income_tax'])
    print("State Personal Property Tax: ", tax_data['state_PersonalProp_Tax'])   


    tax = calculate_tax(tax_data['fed_Taxable_Income'], tax_data['fileStatus'])
    print(f"Tax due for {tax_data['fileStatus']} filer with ${tax_data['fed_Taxable_Income']} income: ${tax}")

    return redirect(url_for('loan_form'))


@app.route('/secondHome')
def secondHome():
    return render_template('secondHome.html')

@app.route('/replacementHome')
def replacementHome():
    return render_template('replacementHome.html')

@app.route('/loan_form', methods=['GET','POST'])
def loan_form():
    return render_template('loan_form.html')

@app.route("/calculate", methods=["POST"])
def calculate():
    data = request.form
    results = calculate_loan(
        float(data["principal"]),
        float(data["downpayment"]),
        float(data["rate"]),
        int(data["term"]),
        float(data["origination"]),
        float(data["closing"]),
        float(data["pmi"])
    )
    return render_template("loan_form.html", results=results)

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





def calculate_loan(principal, downpayment, rate, term, origination, closing, pmi):
    loan_amount = principal - downpayment + origination + closing
    monthly_rate = rate / 100 / 12
    months = term * 12
    monthly_pmi = pmi / 12

    # Monthly payment (principal + interest only)
    if monthly_rate == 0:
        monthly_payment = loan_amount / months
    else:
        monthly_payment = loan_amount * (monthly_rate * (1 + monthly_rate) ** months) / ((1 + monthly_rate) ** months - 1)
    monthly_payment += monthly_pmi

    total_interest = 0
    total_principal = 0
    balance = loan_amount

    for i in range(1, 3 * 12 + 1):  # First 3 years
        interest = balance * monthly_rate
        principal_paid = monthly_payment - interest - monthly_pmi
        total_interest += interest
        total_principal += principal_paid
        balance -= principal_paid

    print(f"Monthly payment is: {monthly_payment}") 

    return {
        "balance": f"{balance:,.2f}",
        "interest_paid": f"{total_interest:,.2f}",
        "principal_paid": f"{total_principal:,.2f}"
    }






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
    threading.Timer(1.25, open_browser).start()
    app.run(debug=True)