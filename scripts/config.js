const AppConfig = {
    storageKey: 'bukukira_db',
    assetCategories: [
        'Bank Savings',
        'Tabung Haji',
        'ASB / ASN',
        'EPF / KWSP',
        'E-wallet',
        'Investment (Stocks/UT)',
        'Gold',
        'Property',
        'Vehicles',
        'Others'
    ],
    liabilityCategories: [
        'Housing Loan',
        'Car Loan',
        'Personal Loan',
        'Education Loan (PTPTN)',
        'Credit Card',
        'Business Financing',
        'Others'
    ],
    liquidCategories: ['Bank Savings', 'Tabung Haji', 'ASB / ASN', 'E-wallet', 'Gold'],
    surplusCategories: ['Bank Savings', 'E-wallet', 'ASB / ASN'],
    cashflowTags: ['income', 'expense', 'saving', 'investment', 'financing'],
    payrollSections: [
        {
            id: 'income',
            title: 'Income',
            code: 'Income',
            kind: 'income',
            rows: ['Primary Salary', 'Side Income', 'Bonus / Commission', 'Allowance']
        },
        {
            id: 'deductions',
            title: 'Auto-Deduction',
            code: 'A',
            kind: 'outflow',
            rows: ['EPF / KWSP', 'Income Tax / LHDN', 'Zakat', 'SOCSO / PERKESO', 'EIS', 'Tabung Haji', 'Insurance', 'Co-op Deduction']
        },
        {
            id: 'bills',
            title: 'Bills',
            code: 'B',
            kind: 'outflow',
            rows: ['Electricity', 'Water', 'Internet', 'Mobile Plan', 'Family Mobile Plan', 'Council / Assessment', 'Utilities Reserve', 'E-wallet Top Up', 'Bank Charges']
        },
        {
            id: 'subscriptions',
            title: 'Subscriptions',
            code: 'B2',
            kind: 'outflow',
            rows: ['Google One', 'Google AI Plus', 'Codex', 'Netflix', 'ChatGPT Plus', 'Claude Code']
        },
        {
            id: 'loans',
            title: 'Loan',
            code: 'C',
            kind: 'outflow',
            rows: ['Home Financing', 'Vehicle Financing', 'Personal Financing', 'Credit Card Payment']
        },
        {
            id: 'contributions',
            title: 'Giving & Family Support',
            code: 'D',
            kind: 'outflow',
            rows: ['Parent Support', 'Household Support', 'Community Fund', 'Charity', 'Education Savings', 'Emergency Giving']
        },
        {
            id: 'investments',
            title: 'Investments',
            code: 'E',
            kind: 'outflow',
            rows: ['ASB / ASN', 'Unit Trust', 'Gold', 'Brokerage Account', 'Robo Advisor', 'Business Investment']
        },
        {
            id: 'expenses',
            title: 'Expenses',
            code: 'F',
            kind: 'outflow',
            rows: ['Groceries', 'Fuel / Transport', 'Home Maintenance', 'Children / Education', 'Medical', 'Dining', 'Personal', 'Others']
        },
        {
            id: 'other',
            title: 'Others (Not Budgeted)',
            code: 'G',
            kind: 'outflow',
            rows: ['Unplanned Purchase', 'Device / Equipment', 'Gifts', 'Travel', 'Festive Budget', 'Miscellaneous']
        }
    ],
    defaultCash: {
        salary: 0,
        bonus: 0,
        tax: 0,
        epf: 0,
        socso: 0,
        eis: 0,
        zakat: 0,
        hrdc: 0,
        employer_rate: 16,
        meals: 0,
        fuel: 0,
        th_self: 0,
        th_kids: 0,
        bills: 0,
        misc: 0
    },
    defaultForecast: {
        currentAge: 30,
        retirementAge: 55,
        expectedGrowth: 5,
        projectionYears: 10,
        newLoanCommitment: 0,
        lifeExpectancy: 85,
        retirementMonthlySpend: 8000,
        retirementMode: 'spend'
    }
};

window.AppConfig = AppConfig;
