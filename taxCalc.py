import pandas as pd
import sys

from collections import OrderedDict

# Define tax brackets by filing status
# Based on 2025 federal tax brackets
# Sources: 
#   1. https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
#   2. https://taxfoundation.org/data/all/federal/2025-tax-brackets/
tax_brackets = {
    'single': OrderedDict([
        # brackets for 2024
        (11_600, 0.10),
        (47_150, 0.12),
        (100_525, 0.22),
        (191_950, 0.24),
        (243_725, 0.32),
        (609_350, 0.35),
        (float('inf'), 0.37)
        # brackets for 2025
        # (11_925, 0.10),
        # (48_475, 0.12),
        # (103_350, 0.22),
        # (197_300, 0.24),
        # (250_525, 0.32),
        # (626_350, 0.35),
        # (float('inf'), 0.37)
    ]),
    'married_filing_separately': OrderedDict([
        # brackets for 2024
        (11_600, 0.10),
        (47_150, 0.12),
        (100_525, 0.22),
        (191_950, 0.24),
        (243_725, 0.32),
        (365_600, 0.35),
        (float('inf'), 0.37) 
        # brackets for 2025
        # (11_925, 0.10),
        # (48_475, 0.12),
        # (103_350, 0.22),
        # (197_300, 0.24),
        # (250_525, 0.32),
        # (375_800, 0.35),
        # (float('inf'), 0.37)      
    ]),  
    'married_filing_jointly': OrderedDict([
        # brackets for 2024
        # (23_200, 0.10), 
        # (94_300, 0.12),
        # (201_050, 0.22),
        # (383_900, 0.24),
        # (487_450, 0.32),
        # (730_200, 0.35),
        # (float('inf'), 0.37)
        # brackets for 2025
        (23_850, 0.10),
        (96_950, 0.12),
        (206_700, 0.22),
        (394_600, 0.24),
        (501_050, 0.32),
        (751_600, 0.35),
        (float('inf'), 0.37)

    ]),
    'surviving_spouse': OrderedDict([
        # brackets for 2024
        (23_200, 0.10),
        (94_300, 0.12),
        (201_050, 0.22),
        (383_900, 0.24),
        (487_450, 0.32),
        (731_200, 0.35),
        (float('inf'), 0.37)
        # brackets for 2025
        # (23_850, 0.10),
        # (96_950, 0.12),
        # (206_700, 0.22),
        # (394_600, 0.24),
        # (501_050, 0.32),
        # (751_600, 0.35),
        # (float('inf'), 0.37)
    ]),
    'head_of_household': OrderedDict([
        # brackets for 2024
        (16_550, 0.10),
        (63_100, 0.12),
        (100_500, 0.22),
        (191_950, 0.24),
        (243_700, 0.32),
        (609_350, 0.35),
        (float('inf'), 0.37)
        # brackets for 2025
        # (17_000, 0.10),
        # (64_850, 0.12),
        # (103_350, 0.22),
        # (197_300, 0.24),
        # (250_500, 0.32),
        # (626_350, 0.35),
        # (float('inf'), 0.37)
    ])
}

def calculate_tax(income, status):
    brackets = tax_brackets.get(status)
    if not brackets:
        raise ValueError(f"Invalid filing status: {status}")

    tax_due = 0.0
    previous_threshold = 0

    for threshold, rate in brackets.items():
        if income > threshold:
            taxable_amount = min(income, threshold) - previous_threshold
            tax_due += taxable_amount * rate
            previous_threshold = threshold
        else:
            break

    # Final bracket (if income exceeds all thresholds)
    if income > previous_threshold:
        # tax_due += (income - previous_threshold) * list(brackets.values())[-1]
        tax_due += (income - previous_threshold) * rate

    return round(tax_due, 2)