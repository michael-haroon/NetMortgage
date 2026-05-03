
# PURPOSE: calculates the deductible portion of a mortgage loan interest in first year of loan
# NOTES:
# 1. Maximum mortgage interest deduction is for interest paid on the first $750,000 of a loan (all filings other than 
#    married filing separately); $375,000 for married filing separately
 

def calculate_loan(loan_amount, rate, term, filing_status):
    monthly_rate = rate / 100 / 12
    months = term * 12
    # monthly_pmi = pmi / 12

    interest = []
    principal_paid = []

    # Monthly payment (principal + interest only)
    if monthly_rate == 0:
        monthly_payment = loan_amount / months
    else:
        monthly_payment = loan_amount * (monthly_rate * (1 + monthly_rate) ** months) / ((1 + monthly_rate) ** months - 1)
    #monthly_payment += monthly_pmi

    total_interest = 0
    total_principal = 0
    balance = loan_amount

    for i in range(1, 12 + 1):  # Year #1 Interest
        interest.append (balance * monthly_rate)
        principal_paid.append(monthly_payment - interest[i-1]) # - monthly_pmi)
        #principal_paid[i] = monthly_payment - interest[i] - monthly_pmi
        total_interest += interest[i-1]
        total_principal += principal_paid[i-1]
        balance -= principal_paid[i-1]
    
    if filing_status == 'married_filing_separately':
        if loan_amount >= 375_000:
            yr1_total_interest_deduction = (375_000/loan_amount) * total_interest
        else:
            yr1_total_interest_deduction = total_interest
    else:
        if loan_amount >= 750_000:
            yr1_total_interest_deduction = (750_000/loan_amount) * total_interest
        else:
            yr1_total_interest_deduction = total_interest

    # print(f"Monthly payment is: {monthly_payment}") 
    # print("deductible mortgage interest paid in Year #1", yr1_total_interest_deduction)


    return round(yr1_total_interest_deduction, 2), round(monthly_payment, 2)      
    # return {
    #     "balance": f"{balance:,.2f}",
    #     "interest_paid": f"{total_interest:,.2f}",
    #     "principal_paid": f"{total_principal:,.2f}"
    # }
