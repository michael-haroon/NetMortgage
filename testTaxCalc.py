from taxCalc import calculate_tax

# Sample usage
income = 500_000
status = 'single'
tax = calculate_tax(income, status)
print(f"Tax due for {status} filer with ${income} income: ${tax}")
