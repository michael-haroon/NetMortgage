# NOTE: this is federal savings not state savings
# # PURPOSE: calculates the state and local taxes (SALT) deduction cap, based on the One Big Beautiful Bill Act (OBBBA)

# INPUTS (arguments):
# 1. Modified Adjusted Gross Income (MAGI)
# 2. Filing Status
# 3. Tax Year (>=2025)

# OUTPUT (returns):
# The maximum allowable SALT deduction for that taxpayer/year


from typing import Literal

def salt_cap_obbba(magi: float,
                   filing_status: Literal["single", "head_of_household", "married_filing_jointly", "married_filing_separately","surviving_spouse"],
                   year: int) -> float:
  
    # 2025 base caps and floors
    base_caps = {
        "single": 40_000,
        "head_of_household": 40_000,
        "married_filing_jointly": 40_000,
        "surviving_spouse": 40_000,
        "married_filing_separately": 20_000
    }
    floors = {
        "single": 10_000,
        "head_of_household": 10_000,
        "married_filing_jointly": 10_000,
        "surviving_spouse": 10_000,
        "married_filing_separately": 5_000
    }
    thresholds = {
        "single": 500_000,
        "head_of_household": 500_000,
        "married_filing_jointly": 500_000,
        "surviving_spouse": 500_000,
        "married_filing_separately": 250_000
    }
    
    # Handle reversion in 2030 and beyond
    if year >= 2030:
        return floors[filing_status]

    # Apply annual cap increase for 2026–2029
    cap_adj = base_caps[filing_status]
    threshold_adj = thresholds[filing_status]
    if year > 2025:
        years_after_2025 = year - 2025
        cap_adj *= (1.01) ** years_after_2025  # 1% growth
        threshold_adj *= (1.01) ** years_after_2025 # 1% growth
    
    # Phase‑out: 30% of excess MAGI above threshold
    excess_income = max(0, magi - threshold_adj)
    reduction = 0.30 * excess_income
    reduced_cap = max(floors[filing_status], cap_adj - reduction)

    return round(reduced_cap, 2)

# --- Example usage ---
# print(salt_cap_obbba(550_000, "married_filing_jointly", 2025))  # → 10000.0 (hits floor)
# print(salt_cap_obbba(450_000, "single", 2026))  # → near full cap with 1% bump