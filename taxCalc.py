import sys

def calculate_progressive_tax(taxable_income, brackets):
    """
    Calculate tax owed on a progressive bracket schedule.

    brackets: list of tuples (limit, rate) ordered by ascending limit.
              'limit' is the upper bound of the bracket;
              use float('inf') for the top bracket.
    """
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
    # Example 2023 Federal brackets for single & married filing jointly
    federal_brackets = {
        'single': [
            (10_275, 0.10),
            (41_775, 0.12),
            (89_075, 0.22),
            (170_050, 0.24),
            (215_950, 0.32),
            (539_900, 0.35),
            (float('inf'), 0.37),
        ],
        'married_filing_jointly': [
            (23_201, 0.10),
            (94_301, 0.12),
            (201_051, 0.22),
            (383_901, 0.24),
            (487_451, 0.32),
            (731_201, 0.35),
            (float('inf'), 0.37),
        ],
        # add other statuses as needed...
    }

    # Example California 2023 brackets for single & married filing jointly
    state_brackets = {
        'CA': {
            'single': [
                (9_325,   0.01),
                (22_107,  0.02),
                (34_892,  0.04),
                (48_435,  0.06),
                (61_214,  0.08),
                (312_686, 0.093),
                (375_221, 0.103),
                (625_369, 0.113),
                (1_000_000, 0.123),
                (float('inf'), 0.133),
            ],
            'married_filing_jointly': [
                (18_650,   0.01),
                (44_214,   0.02),
                (69_784,   0.04),
                (96_870,   0.06),
                (122_428,  0.08),
                (625_372,  0.093),
                (750_442,  0.103),
                (1_250_738,0.113),
                (2_000_000,0.123),
                (float('inf'), 0.133),
            ],
        },
        # extend to other states here...
    }

    # --- User Inputs ---
    try:
        income = float(input("Enter your taxable income: ").replace(',', ''))
    except ValueError:
        print("Please enter a valid numeric income.")
        sys.exit(1)

    status = input("Enter filing status (single / married_filing_jointly): ").strip().lower()
    state  = input("Enter state abbreviation (e.g. CA): ").strip().upper()

    # Lookup bracket schedules
    fed = federal_brackets.get(status)
    st  = state_brackets.get(state, {}).get(status)

    if fed is None:
        print(f"Federal brackets not found for filing status '{status}'.")
        sys.exit(1)
    if st is None:
        print(f"State brackets for {state} / status '{status}' not configured.")
        sys.exit(1)

    # Calculate taxes
    federal_tax = calculate_progressive_tax(income, fed)
    state_tax   = calculate_progressive_tax(income, st)
    total_tax   = federal_tax + state_tax

    # Output
    print("\n--- Tax Summary ---")
    print(f"Federal Tax: ${federal_tax:,.2f}")
    print(f"{state} State Tax: ${state_tax:,.2f}")
    print(f"Total Tax Owed: ${total_tax:,.2f}")


if __name__ == "__main__":
    main()