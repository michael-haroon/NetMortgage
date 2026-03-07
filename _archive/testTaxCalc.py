from calc_tax import calculate_tax

# Sample usage
income = 500_000
status = 'married_filing_jointly'
year = 2025
tax = calculate_tax(income, status,year)
print(f"Tax due for {status} filer with ${income} income in {year}: ${tax}")
