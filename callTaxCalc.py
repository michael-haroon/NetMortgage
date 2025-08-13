from taxCalc import calculate_tax

# Sample usage
income = 1_153_000
status = 'married_filing_jointly'
tax = calculate_tax(income, status)
print(f"Tax due for {status} filer with ${income} income: ${tax}")
