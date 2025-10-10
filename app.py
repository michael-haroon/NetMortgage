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
from calc_AMT import compute_amt
from calc_deduct_loan_interest import calculate_loan
from calc_salt_cap import salt_cap_obbba    
from calc_deduct_prop_tax import calculate_prop_tax_deduction
from calc_deduct_pmi import pmi_deduction
from calc_AMT import REGULAR_TAX_BRACKETS, AMT_PARAMETERS, compute_amt  


# Initialize Flask application
app = Flask(__name__)

# Global dictionary to store tax and loan data
tax_data = {}
# tax data keys are: 
#         'fileStatus'                      --> [user-entered value] Filing Status                                                                 
#         'itemize_Flag'                    --> [user-entered value] Flag indicating whether filer itemized in previous filing ("YES") or not "NO" 
#         'amt_Flag'                        --> [user-entered value] Flag indicating whether filer paid AMT in previous filing ("YES") or not "NO" 
#         'amt_Income'                      --> [user-entered value] Alternative Minimum Tax (AMT) income                                          
#         'amt'                             --> [user-entered value] Alternative Minimum Tax - as listed in filing
#         'agi'                             --> [user-entered value] Adjusted Gross Income (AGI) 
#         'fed_Taxable_Income'              --> [user-entered value] Federal Taxable Income (as listed in filing) 
#         'state_local_income_tax'          --> [user-entered value] State and Local Income Tax Paid in previous filing 
#         'state_PersonalProp_Tax'          --> [user-entered value] State Personal Property Tax Paid in previous filing
#         'other_Deductions'                --> [user-entered value] Other Deductions that the filer may take when they itemize (applies only if itemize_Flag = "NO" for previous year's filing) 
#         'fed_Income_Tax'                  --> [user-entered value] Federal Income Tax Paid in previous filing (as listed in filing)
#         'other_salt'                      --> [calculated value] SALT that is separate from property tax for house in question. Calulcated as the sum of state_local_income_tax and state_PersonalProp_Tax    
#         'salt_cap'                        --> [calculated value] SALT cap based on AGI, filing status, and filing year (as calculated by code)
#         'amt_addback'                     --> [calculated OR entered value] Entered if AMT was not paid but filer itemized; set to '0' if filer paid AMT; set to std_deduction if filer did not itemize
#         'amt_Income_post_house'           --> [calculated value] AMT income after house purchase (as calculated by code) for house in question
#         'amt_pre_house'                   --> [calculated value] Alternative Minimum Tax (as calculated by code) before house purchase
#         'amt_post_house'                  --> [calculated value] Alternative Minimum Tax (as calculated by code) after house purchase for house in question 
#         'fed_Taxable_Income_post_house'   --> [calculated value] Federal Taxable Income after house purchase (as calculated by code) for house in question 
#         'std_taxes_pre_house'             --> [calculated value] Standard (non-AMT) Taxes before house purchase, based on fed_Taxable_Income and fileStatus (as calculated by code)
#         'std_taxes_post_house'            --> [calculated value] Standard (non-AMT) Taxes after house purchase (as calculated by code) for house in question
#         'actual_taxes_due_post_house'     --> [calculated value] Taxes due after house (larger of std tax & AMT) 





loan_data = {}

homeowner_deductions = {}
# homeowner keys are: 
#         'deduct_loan_int'         --> Portion of loan interest (in year #1) that is deductible from federal income taxes
#         'deduct_prop_tax'         --> Portion of property taxes that is deductible from federal income taxes 
#         'deduct_pmi'              --> Portion of PMI that is deductible from federal income taxes



std_deductions = {         # https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
    2025: {
            'single': 15_000,
            'married_filing_jointly': 30_000,
            'surviving_spouse': 30_000,
            'married_filing_separately': 15_000,
            'head_of_household': 22_500
    }
}

@app.route('/')
def home():
    return render_template('frontPage.html')

########################################################### FIRST TIME HOME BUYER ###############################################################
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
            tax_data['amt_Income'] = request.form.get('AMT_Income')
            if tax_data['amt_Income']:
                tax_data['amt_Income'] = tax_data['amt_Income'].replace(',', '').replace('$', '')
                tax_data['amt_Income'] = float(tax_data['amt_Income'])  
            tax_data['amt'] = request.form.get('AMT')
            if tax_data['amt']:
                tax_data['amt'] = tax_data['amt'].replace(',', '').replace('$', '')
                tax_data['amt'] = float(tax_data['amt'])
            tax_data['amt_addback'] = 0
            
        elif tax_data['amt_Flag'] == "NO":
            tax_data['agi'] = request.form.get('agi')
            if tax_data['agi']:
                tax_data['agi'] = tax_data['agi'].replace(',', '').replace('$', '')
                tax_data['agi'] = float(tax_data['agi'])
            tax_data['fed_Taxable_Income'] = request.form.get('fed_Taxable_Income')
            if tax_data['fed_Taxable_Income']:
                tax_data['fed_Taxable_Income'] = tax_data['fed_Taxable_Income'].replace(',', '').replace('$', '')
                tax_data['fed_Taxable_Income'] = float(tax_data['fed_Taxable_Income'])
            tax_data['fed_Income_Tax'] = request.form.get('fed_income_tax')
            if tax_data['fed_Income_Tax']:
                tax_data['fed_Income_Tax'] = tax_data['fed_Income_Tax'].replace(',', '').replace('$', '')
                tax_data['fed_Income_Tax'] = float(tax_data['fed_Income_Tax'])
            tax_data['state_local_income_tax'] = request.form.get('state_income_tax')
            if tax_data['state_local_income_tax']:
                tax_data['state_local_income_tax'] = tax_data['state_local_income_tax'].replace(',', '').replace('$', '')
                tax_data['state_local_income_tax'] = float(tax_data['state_local_income_tax'])
            tax_data['state_PersonalProp_Tax'] = request.form.get('state_PersonalProp_Tax')
            if tax_data['state_PersonalProp_Tax']:
                tax_data['state_PersonalProp_Tax'] = tax_data['state_PersonalProp_Tax'].replace(',', '').replace('$', '')
                tax_data['state_PersonalProp_Tax'] = float(tax_data['state_PersonalProp_Tax'])
            tax_data['amt_addback'] = request.form.get('amt_addback')
            if tax_data['amt_addback']:
                tax_data['amt_addback'] = tax_data['amt_addback'].replace(',', '').replace('$', '')
                tax_data['amt_addback'] = float(tax_data['amt_addback'])
            tax_data['other_salt'] = tax_data['state_local_income_tax'] + tax_data['state_PersonalProp_Tax']


    elif tax_data['itemize_Flag'] == "NO":
        tax_data['amt_Flag'] = "NO"
        tax_data['agi'] = request.form.get('agi_NoItemizing')
        if tax_data['agi']:
            tax_data['agi'] = tax_data['agi'].replace(',', '').replace('$', '')
            tax_data['agi'] = float(tax_data['agi'])
        tax_data['fed_Taxable_Income'] = request.form.get('fed_Taxable_Income_NoItemizing')
        if tax_data['fed_Taxable_Income']:
            tax_data['fed_Taxable_Income'] = tax_data['fed_Taxable_Income'].replace(',', '').replace('$', '')
            tax_data['fed_Taxable_Income'] = float(tax_data['fed_Taxable_Income'])
        tax_data['fed_Income_Tax'] = request.form.get('fed_income_tax_NoItemizing')
        if tax_data['fed_Income_Tax']:
            tax_data['fed_Income_Tax'] = tax_data['fed_Income_Tax'].replace(',', '').replace('$', '')
            tax_data['fed_Income_Tax'] = float(tax_data['fed_Income_Tax'])
        tax_data['state_local_income_tax'] = request.form.get('state_income_tax_NoItemizing')
        if tax_data['state_local_income_tax']:
            tax_data['state_local_income_tax'] = tax_data['state_local_income_tax'].replace(',', '').replace('$', '')
            tax_data['state_local_income_tax'] = float(tax_data['state_local_income_tax'])
        tax_data['state_PersonalProp_Tax'] = request.form.get('state_PersonalProp_Tax_NoItemizing')
        if tax_data['state_PersonalProp_Tax']:
            tax_data['state_PersonalProp_Tax'] = tax_data['state_PersonalProp_Tax'].replace(',', '').replace('$', '')
            tax_data['state_PersonalProp_Tax'] = float(tax_data['state_PersonalProp_Tax'])
        tax_data['other_Deductions'] = request.form.get('other_Deductions_NoItemizing')
        if tax_data['other_Deductions']:
            tax_data['other_Deductions'] = tax_data['other_Deductions'].replace(',', '').replace('$', '')
            tax_data['other_Deductions'] = float(tax_data['other_Deductions'])
        tax_data['other_salt'] = tax_data['state_local_income_tax'] + tax_data['state_PersonalProp_Tax']
        tax_data['amt_addback'] = std_deductions[2025][tax_data['fileStatus']]        # Seems to be the case, based on Form 6251 line 2a  
    
    if not tax_data.get('amt_Income'):  # If amt_Income was not set (i.e., amt_Flag was "NO"), 
        if tax_data['itemize_Flag'] == "YES":  # set amt_Income to taxable income + other_salt + amt_addback if itemized last year
            tax_data['amt_Income'] = tax_data['fed_Taxable_Income'] + tax_data['other_salt'] + tax_data['amt_addback']
        elif tax_data['itemize_Flag'] == "NO":  # set amt_Income to taxable income + std_deductions if did not itemize last year
            tax_data['amt_Income'] = tax_data['fed_Taxable_Income'] + std_deductions[2025][tax_data['fileStatus']]

    print("AMT Addback: ", tax_data['amt_addback'])
    print("AMT Income: ", tax_data['amt_Income'])
    print("filing status: ", tax_data['fileStatus'])
    print("Itemize Flag: ", tax_data['itemize_Flag'])
    
    
    
    return redirect(url_for('loan_form'))

# The following Function is used for loan form calculations. 
# Towards the end of the function, it computes loan payments & tax savings, and redirects to results page, where this info is displayed.
@app.route("/calculate", methods=["POST"])
def calculate():
    # COLLECTING LOAN DATA FROM FORM
    loan_data['loan_amount'] = request.form.get('loan_amount')
    if loan_data['loan_amount']:
        loan_data['loan_amount'] = loan_data['loan_amount'].replace(',', '').replace('$', '')
        loan_data['loan_amount'] = float(loan_data['loan_amount'])
    
    loan_data['discount_points'] = request.form.get('discount_points')
    if loan_data['discount_points']:
        loan_data['discount_points'] = loan_data['discount_points'].replace(',', '').replace('$', '')
        loan_data['discount_points'] = float(loan_data['discount_points'])
    
    loan_data['pmi'] = request.form.get('pmi')
    if loan_data['pmi']:
        loan_data['pmi'] = loan_data['pmi'].replace(',', '').replace('$', '')
        loan_data['pmi'] = float(loan_data['pmi'])
    
    loan_data['prop_tax'] = request.form.get('prop_tax')
    if loan_data['prop_tax']:
        loan_data['prop_tax'] = loan_data['prop_tax'].replace(',', '').replace('$', '')
        loan_data['prop_tax'] = float(loan_data['prop_tax'])
    
    loan_data['rate'] = float(request.form.get('rate'))
    loan_data['term'] = float(request.form.get('term'))
    
    ######### CALCULATING LOAN PAYMENTS & TAX SAVINGS #########       
    # 1. Calculate deductible loan interest & monthly mortgage payment
    loan_deduct_interest, mortgage_payment = calculate_loan(
        loan_data['loan_amount'],
        loan_data['rate'],
        loan_data['term'],
        tax_data['fileStatus']
    )
    homeowner_deductions['deduct_loan_int'] = loan_deduct_interest
    loan_data['monthly_payment'] = mortgage_payment

    print("Deductible Loan Interest (paid in Year #1): ", homeowner_deductions['deduct_loan_int'])
    print("Monthly Mortgage Payment: ", loan_data['monthly_payment']) 
    

    # 2. Calculate deductible PMI
    if tax_data['amt_Flag'] == "YES":
        tax_data['agi'] = tax_data['amt_Income']  # If filer paid AMT last year, use AMT income as AGI. 
                                                  # this is an approximation, but is unlikely to cause any issues, 
                                                  # since AMT filers will likely never qualify for PMI deductions.
                                                  # However, it may be worth revisiting at some point
    pmi_deduct = pmi_deduction(
        tax_data['agi'],
        tax_data['fileStatus'],
        2026,  # Deduction applies for 2026 onward
        loan_data['pmi'] * 12 # if loan_data.get('pmi') else 0  # Total PMI paid annually
    )
    homeowner_deductions['pmi_deduct'] = pmi_deduct
    print("Deductible PMI payments (annual): ", homeowner_deductions['pmi_deduct'])


    # 3. Calculate deductible property taxes
    homeowner_deductions['salt_cap'] = salt_cap_obbba(
        tax_data['agi'], # Note: ASSUMES AGI IS MAGI!! NEED TO FIX IF WE WANT TO BE PRECISE
        tax_data['fileStatus'],
        2025  
    )
    if tax_data['amt_Flag'] == "NO" :
        # Only need to calcualte this if filer did NOT pay AMT
        homeowner_deductions['deduct_prop_tax'] = calculate_prop_tax_deduction(
            loan_data['prop_tax'],
            homeowner_deductions['salt_cap'],
            tax_data['other_salt']
        )
        print ("SALT cap: ", homeowner_deductions['salt_cap'])
        print("Deductible Property Tax: ", homeowner_deductions['deduct_prop_tax'])
    
    elif tax_data['amt_Flag'] == "YES":
        homeowner_deductions['deduct_prop_tax'] = 0
        print("Deductible Property Tax: ", homeowner_deductions['deduct_prop_tax'], " (not deductible since filer paid AMT last year)")
    
    
    # 4. AMT Income & AMT calculations before and after house purchase
    tax_data['amt_Income_post_house'] = tax_data['amt_Income'] - homeowner_deductions['deduct_loan_int']
    
    tax_data['amt_base_pre_house'], tax_data['amt_pre_house'] = compute_amt(
        tax_data['amt_Income'], 
        tax_data['fileStatus'],
        phase_out_rate = 0.25,
        year = 2025    
    )

    tax_data['amt_base_post_house'], tax_data['amt_post_house'] = compute_amt(
        tax_data['amt_Income_post_house'], 
        tax_data['fileStatus'],
        phase_out_rate = 0.25,
        year = 2025    
    )

    print("AMT before house purchase: ", tax_data['amt_pre_house'])
    print("AMT after house purchase: ", tax_data['amt_post_house'])
    print("AMT Income after house purchase: ", tax_data['amt_Income_post_house'])

    # 5. [Standard -non-AMT] Income & taxes due calculations before and after house purchase
    if tax_data['amt_Flag'] == "NO":
        tax_data['std_taxes_pre_house'] = calculate_tax(tax_data['fed_Taxable_Income'], tax_data['fileStatus'])
        
        if tax_data['itemize_Flag'] == "YES":
            tax_data['fed_Taxable_Income_post_house'] = tax_data['fed_Taxable_Income'] - homeowner_deductions['deduct_loan_int'] - homeowner_deductions['deduct_prop_tax'] - homeowner_deductions['pmi_deduct']
        
        elif tax_data['itemize_Flag'] == "NO":
            ## Compare standard deduction vs itemized deduction after house purchase ##
            itemized_deductions_post_house = homeowner_deductions['deduct_loan_int'] + homeowner_deductions['deduct_prop_tax'] + homeowner_deductions['pmi_deduct'] + tax_data['other_Deductions'] + tax_data['other_salt']
            standard_deduction = std_deductions[2025][tax_data['fileStatus']]
            tax_data['fed_Taxable_Income_post_house'] = min(tax_data['fed_Taxable_Income'], tax_data['fed_Taxable_Income'] + standard_deduction - itemized_deductions_post_house)    # fed_Taxable_Income already includes standard deduction
        
        tax_data['std_taxes_post_house'] = calculate_tax(tax_data['fed_Taxable_Income_post_house'], tax_data['fileStatus'])
        tax_data['actual_taxes_due_post_house'] = max(tax_data['std_taxes_post_house'], tax_data['amt_post_house'])

        print("Taxable Income before house purchase: ", tax_data['fed_Taxable_Income'])
        print("Taxable Income after house purchase: ", tax_data['fed_Taxable_Income_post_house'])
        print("Std Taxes before house purchase: ", tax_data['std_taxes_pre_house'])
        print("Std Taxes after house purchase: ", tax_data['std_taxes_post_house'])
        print("AMT after house purchase: ", tax_data['amt_post_house'])
        print("Actual Taxes due after house purchase: ", tax_data['actual_taxes_due_post_house'])

    elif tax_data['amt_Flag'] == "YES":
        tax_data['actual_taxes_due_post_house'] = tax_data['amt_post_house']
        #### In this case, need to recalculate taxable income based on standard deduction ###
        print("Actual Taxes due after house purchase: ", tax_data['actual_taxes_due_post_house'])



 
    #if tax_data['amt_Flag'] == "NO":

    #print("propety taxes: ", loan_data['prop_tax'])
    # tax_data['salt_cap'] = salt_cap_obbba(tax_data['agi'], tax_data['fileStatus'], 2025) # Note: ASSUMES AGI IS MAGI!!
    # tax_data['deductible_prop_tax'] = calculate_prop_tax_deduction(loan_data['prop_tax'],tax_data['salt_cap'], tax_data['other_salt'])
    
    # print(f"SALT cap for {tax_data['fileStatus']} filer with ${tax_data['agi']} MAGI: ${tax_data['salt_cap']}")
    # print(f"Deductible property tax: ${tax_data['deductible_prop_tax']}")
    # print(f"Tax due for {tax_data['fileStatus']} filer with ${tax_data['fed_Taxable_Income']} income: ${tax_data['taxes_due']}")
    return render_template('results_simple.html', tax_data=tax_data, homeowner_deductions=homeowner_deductions, loan_data=loan_data)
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