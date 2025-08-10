import pandas as pd
import sys

def load_brackets(file_path, jurisdiction, status):
    df = pd.read_csv(file_path)
    df = df[(df['jurisdiction'] == jurisdiction) & (df['status'] == status)]
    if df.empty:
        return None
    df['limit'] = df['limit'].replace('inf', float('inf')).astype(float)
    df['rate'] = df['rate'].astype(float)
    return list(zip(df['limit'], df['rate']))

def calculate_progressive_tax(taxable_income, brackets):
    tax = 0.0
    prev_limit = 0.0
    for limit, rate in brackets:
        if taxable_income > limit:
            taxable_at_this_rate = limit - prev_limit
        else:
            taxable_at_this_rate = max(0.0, taxable_income - prev_limit)
        tax += taxable_at_this_rate * rate
        prev_limit = limit
        if taxable_income <= limit:
            break
    return tax

def main():
    try:
        income = float(input("Enter your taxable income: ").replace(',', ''))
    except ValueError:
        print("Please enter a valid numeric income.")
        sys.exit(1)

    status = input("Enter filing status (single / married_filing_jointly): ").strip().lower()
    state  = input("Enter state abbreviation (e.g. CA): ").strip().upper()

    federal_brackets = load_brackets("federal_brackets_2025.csv", "federal", status)
    state_brackets   = load_brackets("state_brackets.csv", state, status)

    if federal_brackets is None:
        print(f"Federal brackets not found for filing status '{status}'.")
        sys.exit(1)
    if state_brackets is None:
        print(f"State brackets for {state} / status '{status}' not configured.")
        sys.exit(1)

    federal_tax = calculate_progressive_tax(income, federal_brackets)
    state_tax   = calculate_progressive_tax(income, state_brackets)
    total_tax   = federal_tax + state_tax

    print("\n--- Tax Summary ---")
    print(f"Federal Tax: ${federal_tax:,.2f}")
    print(f"{state} State Tax: ${state_tax:,.2f}")
    print(f"Total Tax Owed: ${total_tax:,.2f}")

if __name__ == "__main__":
    main()