import pandas as pd
import sys
from collections import OrderedDict
from brackets_and_numbers import tax_brackets, CURRENT_TAX_YEAR


def calculate_tax(income, status,year):
    brackets = tax_brackets[year].get(status)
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