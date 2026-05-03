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


####################################### AMT PARAMETERS ########################################
# Sources: 1. https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
#          2.  https://taxfoundation.org/data/all/federal/2025-tax-brackets/
AMT_PARAMETERS = {
    2025: {
        'exemption': {
            'single': 88_100,
            'married_filing_jointly': 137_000,
            'surviving_spouse': 137_000,
            'married_filing_separately': 68_500,
            'head_of_household': 88_100
        },
        'phase_out_start': {
            'single': 626_350,
            'married_filing_jointly': 1_252_700,
            'surviving_spouse': 1_252_700,
            'married_filing_separately': 626_350,
            'head_of_household': 626_350
        },
        'threshold_26':  {
            'single': 239_100,
            'married_filing_jointly': 239_100,
            'surviving_spouse': 239_100,
            'married_filing_separately': 119_550,
            'head_of_household': 239_100
        },
        'rates': {
            'low': 0.26,
            'high': 0.28
        }
    }
}

AMT_PhaseOut_Rate = 0.25  # 25% phase-out rate for exemption
###############################################################################################


###################################### PMI PARAMETERS ###########################################
# Source: One Big Beautiful Bill Act rules (effective 2026) -NEED OFFICIAL SOURCE
PMI_PARAMETERS = {
    2025: {
        'full_limit': {
            'single': 0,
            'head_of_household': 0,
            'married_filing_jointly': 0,
            'surviving_spouse': 0,
            'married_filing_separately': 0
        },
        'phaseout_limit': {
            'single': 0,
            'head_of_household': 0,
            'married_filing_jointly': 0,
            'surviving_spouse': 0,
            'married_filing_separately': 0
        }
    },
    2026: {
        'full_limit': {
            'single': 100_000,
            'head_of_household': 100_000,
            'married_filing_jointly': 100_000,
            'surviving_spouse': 100_000,
            'married_filing_separately': 50_000
        },
        'phaseout_limit': {
            'single': 110_000,
            'head_of_household': 110_000,
            'married_filing_jointly': 110_000,
            'surviving_spouse': 110_000,
            'married_filing_separately': 55_000
        }
    }
}
###############################################################################################

###################################### FILING YEAR ##############################################
CURRENT_TAX_YEAR = '2025'