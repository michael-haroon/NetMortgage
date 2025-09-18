#!/usr/bin/env python3

import matplotlib.pyplot as plt

"""
AMT Calculator for 2025

Based on 2025 exemption and phase-out thresholds:
  Single: exemption $88,100; phase-out starts at $626,350
  Married filing jointly: exemption $137,000; phase-out starts at $1,252,700
  Married filing separately: exemption $68,500; phase-out starts at $626,350
  Head of household: same as single

AMT rates: 26% up to $221,300 of AMT base, 28% above that.

Regular tax brackets for 2025 are predefined here; adjust if IRS updates.
"""

AMT_PARAMETERS = {
    2025: {
        'exemption': {
            'single': 88100,
            'married_filing_jointly': 137000,
            'surviving_spouse': 137000,
            'married_filing_separately': 68500,
            'head_of_household': 88100
        },
        'phase_out_start': {
            'single': 626350,
            'married_filing_jointly': 1252700,
            'surviving_spouse': 1252700,
            'married_filing_separately': 626350,
            'head_of_household': 626350
        },
        'threshold_26': 221300,
        'rates': {
            'low': 0.26,
            'high': 0.28
        }
    }
}

REGULAR_TAX_BRACKETS = {
    2025: {
        'single': [
            (11000, 0.10),
            (44725, 0.12),
            (95375, 0.22),
            (182100, 0.24),
            (231250, 0.32),
            (578125, 0.35),
            (float('inf'), 0.37),
        ],
        'married_filing_jointly': [
            (22000, 0.10),
            (89450, 0.12),
            (190750, 0.22),
            (364200, 0.24),
            (462500, 0.32),
            (693750, 0.35),
            (float('inf'), 0.37),
        ],
        'surviving_spouse': [
            (22000, 0.10),
            (89450, 0.12),
            (190750, 0.22),
            (364200, 0.24),
            (462500, 0.32),
            (693750, 0.35),
            (float('inf'), 0.37),
        ],

        'married_filing_separately': [
            (11000, 0.10),
            (44725, 0.12),
            (95375, 0.22),
            (182100, 0.24),
            (231250, 0.32),
            (346875, 0.35),
            (float('inf'), 0.37),
        ],
        'head_of_household': [
            (15700, 0.10),
            (59850, 0.12),
            (95350, 0.22),
            (182100, 0.24),
            (231250, 0.32),
            (578100, 0.35),
            (float('inf'), 0.37),
        ]
    }
}


def compute_regular_tax(income, status, year):
    """
    Compute regular tax liability based on ordinary brackets.
    """
    brackets = REGULAR_TAX_BRACKETS[year][status]
    tax = 0.0
    last_limit = 0.0

    for limit, rate in brackets:
        if income <= limit:
            tax += (income - last_limit) * rate
            break
        else:
            tax += (limit - last_limit) * rate
            last_limit = limit

    return tax


def compute_amt(liability_income, status, phase_out_rate, year):
    """
    Compute AMT tax and whether it's higher than regular tax.
    """
    params = AMT_PARAMETERS[year]
    exem = params['exemption'][status]
    phase_start = params['phase_out_start'][status]
    threshold = params['threshold_26']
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


def main():
    # Input collection
    # status_map = {
    #     'single': 'single',
    #     'mfj': 'married_filing_jointly',
    #     'mfs': 'married_filing_separately',
    #     'hoh': 'head_of_household',
    #     'ss': 'surviving_spouse'
    # }

    # print("Alternative Minimum Tax Calculator (2025)")
    # s = input("Filing status (single, mfj, mfs, hoh): ").strip().lower()
    # status = status_map.get(s)
    # if not status:
    #     print("Unknown status. Use: single, mfj, mfs, hoh.")
    #     return

    # try:
    #     income = float(input("Regular taxable income: "))
    #     add_backs = float(input("AMT add-back deductions: "))
    # except ValueError:
    #     print("Please enter numeric values.")
    #     return

    # year = int(input("Tax year (e.g., 2025): ").strip())
    # if year not in AMT_PARAMETERS:
    #     print(f"Year {year} not supported. Update parameters for other years.")
    #     return

    # Compute values
    income = list(range(50_000,1_500_000+1,50_000))
    add_backs = 40000  # Example add-backs
    status = 'married_filing_separately'  # Example status
    year = 2025

    phase_out_rate = 0.25  # 25% phase-out rate for exemption

    regular_tax = []
    amt_base = []
    amt_tax = []

    for inc in income:
        reg_tax = compute_regular_tax(inc, status, year)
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