# PURPOSE: calculates the deductible portion of the property taxes for the house that is the subject of the mortgage 
# 
# Function takes as inputs:
#   1. SALT allowable cap for that taxpayer (from salt_cap_obbba in calc_salt_cap module)
#   2. Other state and local taxes paid (excluding property tax for the house that is the subject of the mortgage)
#   3. Property tax paid for the house that is the subject of the mortgage (monthly amount)


def calculate_prop_tax_deduction(prop_tax_paid, salt_cap_allowable, other_salt_paid):
    # Calculate total 
    if other_salt_paid >= salt_cap_allowable:
        prop_tax_deduction = 0  # No deduction resulting from property tax if other SALT exceeds cap
    else:
        max_allowed_prop_tax_deduction = salt_cap_allowable - other_salt_paid 
        prop_tax_deduction = min(prop_tax_paid*12, max_allowed_prop_tax_deduction)
      
    return (prop_tax_deduction)  # Ensure no negative deduction

# Example usage  
# salt_cap = 10000  # Example SALT cap
# other_salt = 4000  # Example other SALT paid
# prop_tax_paid = 8000  # Example property tax paid
# deduction = calculate_prop_tax_deduction(prop_tax_paid, salt_cap, other_salt)
# print(f"Deductible property tax: {deduction}")  # Should print 7000.0
# Note: This function assumes that the SALT cap is already calculated and passed as an argument.
# It does not calculate the SALT cap itself, which should be done using the salt_cap_obbba function from the calc_salt_cap module.