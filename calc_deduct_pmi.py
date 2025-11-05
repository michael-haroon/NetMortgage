from brackets_and_numbers import AMT_PARAMETERS, tax_brackets, CURRENT_TAX_YEAR, AMT_PhaseOut_Rate

year = int(CURRENT_TAX_YEAR)

def pmi_deduction(agi, filing_status, year, total_pmi_paid):
    """
    Calculate deductible portion of mortgage insurance premiums (PMI)
    under the One Big Beautiful Bill Act rules.

    Parameters:
        agi (float): Adjusted Gross Income.
        filing_status (str): 'single', 'married_joint', or 'married_separate'.
        year (int): Tax year. Deduction applies for 2026 onward.
        total_pmi_paid (float): Total PMI premiums paid per month.

    Returns:
        float: Deductible PMI amount.
    """

    # No deduction before 2026
    if year < 2026:
        return 0.0

    # Thresholds from OBBBA (mirroring pre-2022 rules)
    if filing_status.lower() in ["single", "head_of_household", "married_filing_jointly", "surviving_spouse"]:
        full_limit = 100_000
        phaseout_limit = 110_000
    elif filing_status.lower() == "married_filing_separately":
        full_limit = 50_000
        phaseout_limit = 55_000
    else:
        raise ValueError("Invalid filing status.")

    if agi <= full_limit:
        return total_pmi_paid
    elif agi >= phaseout_limit:
        return 0.0
    else:
        # Linear phase-out
        reduction_fraction = (phaseout_limit - agi) / (phaseout_limit - full_limit)
        return total_pmi_paid * reduction_fraction


# Example usage:
if __name__ == "__main__":
    agi = 100_000
    filing_status = "single"
    year = 2026
    total_pmi_paid = 3_000.00

    deductible = pmi_deduction(agi, filing_status, year, total_pmi_paid)
    print(f"Deductible PMI for {year}: ${deductible:,.2f}")