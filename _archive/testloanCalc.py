from calc_deduct_loan_interest import calculate_loan

loan_amount = 350_000
rate = 6
term = 30  # in years
# origination = 2_000
# closing = 1_500
pmi = 0  # annual PMI cost
filing_status = 'married_filing_jointly'  # Example filing status, can be 'single', 'married', etc.

# Calculate the loan details
loan_deduct_interest, mortgage_payment = calculate_loan(loan_amount, rate, term, filing_status)
print("Loan Deductible Interest: ", loan_deduct_interest)
print("Monthly Mortgage Payment: ", mortgage_payment)
