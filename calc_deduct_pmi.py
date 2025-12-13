from brackets_and_numbers import AMT_PARAMETERS, tax_brackets, CURRENT_TAX_YEAR, AMT_PhaseOut_Rate, PMI_PARAMETERS

year = int(CURRENT_TAX_YEAR)

def pmi_deduction(agi, filing_status, year, total_pmi_paid): #, pmi_parameters):
    """
    Calculate deductible portion of mortgage insurance premiums (PMI)
    under the One Big Beautiful Bill Act rules.

    Parameters:
        agi (float): Adjusted Gross Income.
        filing_status (str): 'single', 'married_joint', or 'married_separate'.
        year (int): Tax year. Deduction applies for 2026 onward.
        total_pmi_paid (float): Total PMI premiums paid per month.
        pmi_parameters (dict): PMI threshold parameters by year and filing status.

    Returns:
        float: Deductible PMI amount.
    """

    # No deduction before 2026
    if year < 2026:
        return 0.0

    # Get thresholds from pmi_parameters
    if year not in PMI_PARAMETERS: #pmi_parameters:
        raise ValueError(f"PMI parameters not available for year {year}.")
    
    full_limit = PMI_PARAMETERS[year]['full_limit'].get(filing_status.lower())
    phaseout_limit = PMI_PARAMETERS[year]['phaseout_limit'].get(filing_status.lower())
    
    if full_limit is None or phaseout_limit is None:
        raise ValueError(f"Invalid filing status or missing parameters for {filing_status}.")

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
    agi = 50_000
    filing_status = "single"
    year = 2026
    total_pmi_paid = 3_000.00

    deductible = pmi_deduction(agi, filing_status, year, total_pmi_paid) #, PMI_PARAMETERS)
    print(f"Deductible PMI for {year}: ${deductible:,.2f}")