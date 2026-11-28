/* Copper Pot sample data: the Moreau household, November 2026.
   Everything here is editable in the app and stored in localStorage;
   nothing is fetched from a network. Amounts are US dollars. */

var COPPER_POT_VERSION = 1;
var COPPER_POT_MONTH = '2026-11';
var COPPER_POT_MONTH_LABEL = 'November 2026';

var EXPENSE_CATEGORIES = [
  'Housing', 'Groceries', 'Utilities', 'Transport', 'Dining Out',
  'Household', 'Health', 'Entertainment', 'Clothing', 'Personal',
  'Subscriptions', 'Other'
];

var INCOME_CATEGORIES = ['Salary', 'Freelance', 'Refund', 'Other income'];

/* Monthly spending limits the family set for November. */
var SAMPLE_BUDGETS = {
  'Housing': 1450,
  'Groceries': 650,
  'Utilities': 310,
  'Transport': 280,
  'Dining Out': 220,
  'Household': 180,
  'Health': 150,
  'Entertainment': 120,
  'Clothing': 100,
  'Personal': 90,
  'Subscriptions': 65,
  'Other': 50
};

/* id, date, kind (income|expense), category, note, amount. */
var SAMPLE_TRANSACTIONS = [
  { id: 't001', date: '2026-11-01', kind: 'expense', category: 'Housing', note: 'November rent', amount: 1450.00 },
  { id: 't002', date: '2026-11-01', kind: 'income', category: 'Salary', note: 'Ana paycheck, first half', amount: 2600.00 },
  { id: 't003', date: '2026-11-02', kind: 'expense', category: 'Groceries', note: 'Weekly shop at GreenMart', amount: 148.20 },
  { id: 't004', date: '2026-11-03', kind: 'expense', category: 'Transport', note: 'Bus passes for two', amount: 96.00 },
  { id: 't005', date: '2026-11-04', kind: 'expense', category: 'Dining Out', note: 'Pizza night with the kids', amount: 42.50 },
  { id: 't006', date: '2026-11-05', kind: 'expense', category: 'Subscriptions', note: 'Gym membership', amount: 45.00 },
  { id: 't007', date: '2026-11-06', kind: 'expense', category: 'Household', note: 'Laundry detergent and cleaning supplies', amount: 38.40 },
  { id: 't008', date: '2026-11-07', kind: 'expense', category: 'Groceries', note: 'Farmers market', amount: 61.75 },
  { id: 't009', date: '2026-11-08', kind: 'expense', category: 'Entertainment', note: 'Cinema tickets, family of four', amount: 54.00 },
  { id: 't010', date: '2026-11-09', kind: 'expense', category: 'Health', note: 'Pharmacy, flu medicine', amount: 27.90 },
  { id: 't011', date: '2026-11-10', kind: 'expense', category: 'Groceries', note: 'Weekly shop at GreenMart', amount: 132.60 },
  { id: 't012', date: '2026-11-11', kind: 'expense', category: 'Transport', note: 'Fuel for the car', amount: 48.30 },
  { id: 't013', date: '2026-11-12', kind: 'expense', category: 'Utilities', note: 'Electric bill', amount: 132.00 },
  { id: 't014', date: '2026-11-13', kind: 'income', category: 'Freelance', note: 'Weekend design work, Ana', amount: 220.00 },
  { id: 't015', date: '2026-11-14', kind: 'expense', category: 'Dining Out', note: 'Lunch out after soccer practice', amount: 36.80 },
  { id: 't016', date: '2026-11-15', kind: 'income', category: 'Salary', note: 'Marc paycheck, first half', amount: 2600.00 },
  { id: 't017', date: '2026-11-15', kind: 'expense', category: 'Utilities', note: 'Internet bill', amount: 79.00 },
  { id: 't018', date: '2026-11-16', kind: 'expense', category: 'Groceries', note: 'Weekly shop at GreenMart', amount: 141.35 },
  { id: 't019', date: '2026-11-17', kind: 'expense', category: 'Clothing', note: 'Winter coats for the kids', amount: 89.00 },
  { id: 't020', date: '2026-11-18', kind: 'expense', category: 'Utilities', note: 'Water bill', amount: 46.00 },
  { id: 't021', date: '2026-11-19', kind: 'expense', category: 'Transport', note: 'Fuel for the car', amount: 51.20 },
  { id: 't022', date: '2026-11-20', kind: 'expense', category: 'Utilities', note: 'Mobile phone, two lines', amount: 85.00 },
  { id: 't023', date: '2026-11-21', kind: 'expense', category: 'Dining Out', note: 'Dinner with friends', amount: 58.40 },
  { id: 't024', date: '2026-11-22', kind: 'expense', category: 'Household', note: 'New vacuum bags and light bulbs', amount: 24.10 },
  { id: 't025', date: '2026-11-23', kind: 'expense', category: 'Groceries', note: 'Weekly shop at GreenMart', amount: 126.90 },
  { id: 't026', date: '2026-11-24', kind: 'expense', category: 'Entertainment', note: 'Board game for family night', amount: 32.00 },
  { id: 't027', date: '2026-11-25', kind: 'expense', category: 'Utilities', note: 'Car insurance, monthly', amount: 118.00 },
  { id: 't028', date: '2026-11-26', kind: 'income', category: 'Freelance', note: 'Illustration job, Marc', amount: 200.00 },
  { id: 't029', date: '2026-11-26', kind: 'expense', category: 'Groceries', note: 'Thanksgiving groceries', amount: 96.45 },
  { id: 't030', date: '2026-11-27', kind: 'expense', category: 'Personal', note: 'Haircuts for Marc and Leo', amount: 52.00 },
  { id: 't031', date: '2026-11-28', kind: 'expense', category: 'Transport', note: 'Taxi to the airport for Ana', amount: 28.00 }
];

/* Recurring bills for the month. paid: true once the family marks it paid. */
var SAMPLE_BILLS = [
  { id: 'b01', name: 'Rent', amount: 1450.00, dueDay: 1, paid: true },
  { id: 'b02', name: 'Gym membership', amount: 45.00, dueDay: 5, paid: true },
  { id: 'b03', name: 'Streaming bundle', amount: 32.00, dueDay: 8, paid: true },
  { id: 'b04', name: 'Electric bill', amount: 132.00, dueDay: 12, paid: true },
  { id: 'b05', name: 'Internet', amount: 79.00, dueDay: 15, paid: true },
  { id: 'b06', name: 'Water bill', amount: 46.00, dueDay: 18, paid: true },
  { id: 'b07', name: 'Mobile phone, two lines', amount: 85.00, dueDay: 20, paid: true },
  { id: 'b08', name: 'Car insurance', amount: 118.00, dueDay: 25, paid: true },
  { id: 'b09', name: 'Home insurance', amount: 96.00, dueDay: 28, paid: false }
];

/* Savings goals: saved so far, and the target. */
var SAMPLE_GOALS = [
  { id: 'g01', name: 'Emergency fund', saved: 2400, target: 6000, note: 'Three months of essentials, one step at a time.' },
  { id: 'g02', name: 'Summer vacation', saved: 850, target: 2000, note: 'A week at the coast in July.' },
  { id: 'g03', name: 'New car down payment', saved: 1200, target: 5000, note: 'Trading in the old sedan next spring.' }
];

/* Monthly totals for the last six months, for the Reports page.
   November is computed live from the transactions above; the rest are history. */
var SAMPLE_HISTORY = [
  { month: '2026-06', label: 'Jun', income: 5420, spending: 3985 },
  { month: '2026-07', label: 'Jul', income: 5620, spending: 4210 },
  { month: '2026-08', label: 'Aug', income: 5480, spending: 4460 },
  { month: '2026-09', label: 'Sep', income: 5620, spending: 4075 },
  { month: '2026-10', label: 'Oct', income: 5620, spending: 4120 }
];

function sampleState() {
  return {
    version: COPPER_POT_VERSION,
    month: COPPER_POT_MONTH,
    budgets: JSON.parse(JSON.stringify(SAMPLE_BUDGETS)),
    transactions: JSON.parse(JSON.stringify(SAMPLE_TRANSACTIONS)),
    bills: JSON.parse(JSON.stringify(SAMPLE_BILLS)),
    goals: JSON.parse(JSON.stringify(SAMPLE_GOALS)),
    history: JSON.parse(JSON.stringify(SAMPLE_HISTORY))
  };
}
