from collections import OrderedDict

# This script contains tax brackets and various numbers used for tax calcualtions


####################################### TAX BRACKETS ###############################################
# Sources:  1. https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
#           2. https://taxfoundation.org/data/all/federal/2025-tax-brackets/
tax_brackets = {
    2024: {
        'single': OrderedDict([
            (11_600, 0.10),
            (47_150, 0.12),
            (100_525, 0.22),
            (191_950, 0.24),
            (243_725, 0.32),
            (609_350, 0.35),
            (float('inf'), 0.37),
        ]),
        'married_filing_separately': OrderedDict([
            (11_600, 0.10),
            (47_150, 0.12),
            (100_525, 0.22),
            (191_950, 0.24),
            (243_725, 0.32),
            (365_600, 0.35),
            (float('inf'), 0.37),
        ]),
        'married_filing_jointly': OrderedDict([
            (23_200, 0.10),
            (94_300, 0.12),
            (201_050, 0.22),
            (383_900, 0.24),
            (487_450, 0.32),
            (730_200, 0.35),
            (float('inf'), 0.37),
        ]),
        'surviving_spouse': OrderedDict([
            (23_200, 0.10),
            (94_300, 0.12),
            (201_050, 0.22),
            (383_900, 0.24),
            (487_450, 0.32),
            (731_200, 0.35),
            (float('inf'), 0.37),
        ]),
        'head_of_household': OrderedDict([
            (16_550, 0.10),
            (63_100, 0.12),
            (100_500, 0.22),
            (191_950, 0.24),
            (243_700, 0.32),
            (609_350, 0.35),
            (float('inf'), 0.37),
        ]),
    },
    2025: {
        'single': OrderedDict([
            (11_925, 0.10),
            (48_475, 0.12),
            (103_350, 0.22),
            (197_300, 0.24),
            (250_525, 0.32),
            (626_350, 0.35),
            (float('inf'), 0.37),
        ]),
        'married_filing_separately': OrderedDict([
            (11_925, 0.10),
            (48_475, 0.12),
            (103_350, 0.22),
            (197_300, 0.24),
            (250_525, 0.32),
            (375_800, 0.35),
            (float('inf'), 0.37),
        ]),
        'married_filing_jointly': OrderedDict([
            (23_850, 0.10),
            (96_950, 0.12),
            (206_700, 0.22),
            (394_600, 0.24),
            (501_050, 0.32),
            (751_600, 0.35),
            (float('inf'), 0.37),
        ]),
        'surviving_spouse': OrderedDict([
            (23_850, 0.10),
            (96_950, 0.12),
            (206_700, 0.22),
            (394_600, 0.24),
            (501_050, 0.32),
            (751_600, 0.35),
            (float('inf'), 0.37),
        ]),
        'head_of_household': OrderedDict([
            (17_000, 0.10),
            (64_850, 0.12),
            (103_350, 0.22),
            (197_300, 0.24),
            (250_500, 0.32),
            (626_350, 0.35),
            (float('inf'), 0.37),
        ]),
    },
}
##################################################################################################


####################################### STANDARD DEDUCTIONS ######################################
# Source: https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
std_deductions = {         
    2025: {
            'single': 15_000,
            'married_filing_jointly': 30_000,
            'surviving_spouse': 30_000,
            'married_filing_separately': 15_000,
            'head_of_household': 22_500
    }
}
###############################################################################################


###################################### FILING YEAR ##############################################
CURRENT_TAX_YEAR = '2025'