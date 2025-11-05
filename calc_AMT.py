#!/usr/bin/env python3

import matplotlib.pyplot as plt
from brackets_and_numbers import AMT_PARAMETERS, tax_brackets, CURRENT_TAX_YEAR, AMT_PhaseOut_Rate
from calc_tax import calculate_tax  

def compute_amt(liability_income, status, phase_out_rate, year):

    params = AMT_PARAMETERS[year]
    exem = params['exemption'][status]
    phase_start = params['phase_out_start'][status]
    threshold = params['threshold_26'][status]
    low_rate = params['rates']['low']
    high_rate = params['rates']['high']

    # Phase-out of exemption
    if liability_income > phase_start:
        reduction = phase_out_rate * (liability_income - phase_start)
        exemption = max(0, exem - reduction)
    else:
        exemption = exem

    # AMT base
    amt_base = max(0, liability_income - exemption)

    # Tentative minimum tax
    if amt_base <= threshold:
        amt_tax = amt_base * low_rate
    else:
        amt_tax = threshold * low_rate + (amt_base - threshold) * high_rate

    return amt_base, amt_tax

## TEST SCRIPT
def main():
   
    # Compute values
    income = list(range(50_000,2_500_000+1,50_000))
    add_backs = 32_500  # Example add-backs
    status = 'married_filing_jointly'  # Example status
    year = int(CURRENT_TAX_YEAR)

    phase_out_rate = AMT_PhaseOut_Rate  

    regular_tax = []
    amt_base = []
    amt_tax = []

    for inc in income:
        reg_tax = calculate_tax(inc, status, year)
        regular_tax.append(reg_tax)
        
    # regular_tax = compute_regular_tax(income, status, year)
    #amti = income + add_backs
    amti = [n + add_backs for n in income]
    for amti_val in amti:
        base, tax = compute_amt(amti_val, status, phase_out_rate, year)
        amt_base.append(base)
        amt_tax.append(tax)
    
    #amt_base, amt_tax = compute_amt(amti, status,phase_out_rate, year)
    #amt_due = max(amt_tax - regular_tax, 0)

    # Output results
    print("\nResults:")
    #print(f" Regular tax liability: ${regular_tax:,.2f}")
    print("regular tax", regular_tax)
    print("AMT Taxes Due", amt_tax)
    print(type(AMT_PARAMETERS))
    
    plt.plot(income, regular_tax, label='Regular Tax', marker='o')
    plt.plot(income, amt_tax, label='AMT Tax', marker='x')
    plt.xlabel('Taxable Income ($)')
    plt.ylabel('Tax Liability ($)')
    plt.title(f'Regular Tax vs AMT for {status.replace("_", " ").title()} (2025)')

    plt.legend()
    plt.grid(True)
    plt.show()
    #print(f" AMT taxable income (AMTI): ${amti:,.2f}")
    # print(f" Tentative minimum tax: ${amt_tax:,.2f}")
    # if amt_due > 0:
    #     print(f" AMT owed: ${amt_due:,.2f}  <-- You owe AMT")
    # else:
    #     print(" No AMT owed; regular tax exceeds AMT liability")


if __name__ == "__main__":
    main()