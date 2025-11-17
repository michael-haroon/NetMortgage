# apr_example.py
# Simple APR calculator for a fixed-rate mortgage with upfront fees.
# Requires: numpy and scipy (scipy optional; fallback bisection implemented).

import math

try:
    import numpy as np
    from scipy.optimize import brentq
except Exception:
    np = None
    brentq = None

def monthly_payment(note_rate_annual, principal, years, periods_per_year=12):
    r = note_rate_annual / periods_per_year
    n = years * periods_per_year
    if r == 0:
        return principal / n
    return principal * (r * (1 + r)**n) / ((1 + r)**n - 1)

def pv_of_payments(payments, annual_rate, periods_per_year=12):
    r = annual_rate / periods_per_year
    pv = 0.0
    for i, p in enumerate(payments, start=1):
        pv += p / ((1 + r) ** i)
    return pv

def apr_from_fixed(note_rate, loan_amount, term_years, fees, periods_per_year=12):
    pmt = monthly_payment(note_rate, loan_amount, term_years, periods_per_year)
    n_periods = term_years * periods_per_year
    payments = [pmt] * n_periods
    proceeds = loan_amount - fees

    def f(apr):
        return pv_of_payments(payments, apr, periods_per_year) - proceeds

    low, high = 0.0, 0.5  # 0% to 50% annual APR bracket
    f_low, f_high = f(low), f(high)
    # expand if needed
    while f_low * f_high > 0:
        high *= 2
        f_high = f(high)
        if high > 5:
            raise RuntimeError("Cannot bracket root; check inputs.")

    if brentq is not None:
        apr = brentq(f, low, high, xtol=1e-12, rtol=1e-10, maxiter=200)
    else:
        # bisection
        for _ in range(200):
            mid = (low + high) / 2
            fm = f(mid)
            if abs(fm) < 1e-12:
                apr = mid
                break
            if f_low * fm <= 0:
                high = mid
                f_high = fm
            else:
                low = mid
                f_low = fm
        else:
            apr = (low + high) / 2

    return apr, pmt

if __name__ == "__main__":
    loan = 300_000.0
    note_rate = 0.0625        # 4.00%
    term = 30               # years
    fees = 14_000.0         # upfront fees

    apr, monthly = apr_from_fixed(note_rate, loan, term, fees)
    print(f"Note rate: {note_rate:.3%}")
    print(f"Monthly payment: ${monthly:,.2f}")
    print(f"Upfront fees: ${fees:,.2f}")
    print(f"APR: {apr:.5%}")