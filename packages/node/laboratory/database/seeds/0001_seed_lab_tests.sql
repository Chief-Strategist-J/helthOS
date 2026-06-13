-- Seed: common laboratory tests
-- Covers CBC, metabolic panels, lipid panel, liver function, thyroid, urinalysis,
-- coagulation, cardiac markers, diabetes markers, and infectious disease.
-- tenant_id IS NULL — these are global catalog entries available to all tenants.

BEGIN;

INSERT INTO lab_tests (id, tenant_id, name, code, category, unit, reference_range, turnaround_hours, price, is_active) VALUES

-- ─── Complete Blood Count (CBC) ───────────────────────────────────────────
(gen_random_uuid(), NULL, 'Complete Blood Count',          'CBC',     'Hematology',    'panel',  'See individual components', 4,  350.00, true),
(gen_random_uuid(), NULL, 'Hemoglobin',                    'HGB',     'Hematology',    'g/dL',   'M: 13.5-17.5 | F: 12.0-15.5', 4, 150.00, true),
(gen_random_uuid(), NULL, 'Hematocrit',                    'HCT',     'Hematology',    '%',      'M: 41-53 | F: 36-46',  4,  100.00, true),
(gen_random_uuid(), NULL, 'White Blood Cell Count',        'WBC',     'Hematology',    '10^3/uL','4.5-11.0',             4,  120.00, true),
(gen_random_uuid(), NULL, 'Platelet Count',                'PLT',     'Hematology',    '10^3/uL','150-400',              4,  120.00, true),
(gen_random_uuid(), NULL, 'Red Blood Cell Count',          'RBC',     'Hematology',    '10^6/uL','M: 4.5-5.9 | F: 4.0-5.2', 4, 100.00, true),
(gen_random_uuid(), NULL, 'Mean Corpuscular Volume',       'MCV',     'Hematology',    'fL',     '80-100',               4,  100.00, true),

-- ─── Basic Metabolic Panel ───────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Sodium',                        'NA',      'Chemistry',     'mEq/L',  '136-145',              6,  80.00,  true),
(gen_random_uuid(), NULL, 'Potassium',                     'K',       'Chemistry',     'mEq/L',  '3.5-5.1',              6,  80.00,  true),
(gen_random_uuid(), NULL, 'Chloride',                      'CL',      'Chemistry',     'mEq/L',  '98-107',               6,  80.00,  true),
(gen_random_uuid(), NULL, 'Bicarbonate',                   'CO2',     'Chemistry',     'mEq/L',  '22-29',                6,  80.00,  true),
(gen_random_uuid(), NULL, 'Blood Urea Nitrogen',           'BUN',     'Chemistry',     'mg/dL',  '7-20',                 6,  90.00,  true),
(gen_random_uuid(), NULL, 'Creatinine',                    'CREAT',   'Chemistry',     'mg/dL',  'M: 0.74-1.35 | F: 0.59-1.04', 6, 100.00, true),
(gen_random_uuid(), NULL, 'Glucose',                       'GLU',     'Chemistry',     'mg/dL',  '70-99 (fasting)',      2,  70.00,  true),
(gen_random_uuid(), NULL, 'Calcium',                       'CA',      'Chemistry',     'mg/dL',  '8.5-10.2',             6,  90.00,  true),

-- ─── Lipid Panel ────────────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Total Cholesterol',             'TCHOL',   'Lipids',        'mg/dL',  '<200 desirable',       8,  120.00, true),
(gen_random_uuid(), NULL, 'LDL Cholesterol',               'LDL',     'Lipids',        'mg/dL',  '<100 optimal',         8,  130.00, true),
(gen_random_uuid(), NULL, 'HDL Cholesterol',               'HDL',     'Lipids',        'mg/dL',  'M: >40 | F: >50',      8,  130.00, true),
(gen_random_uuid(), NULL, 'Triglycerides',                 'TRIG',    'Lipids',        'mg/dL',  '<150 normal',          8,  120.00, true),

-- ─── Liver Function Tests ────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Alanine Aminotransferase',      'ALT',     'Liver',         'U/L',    'M: 7-56 | F: 7-45',    8,  100.00, true),
(gen_random_uuid(), NULL, 'Aspartate Aminotransferase',    'AST',     'Liver',         'U/L',    '10-40',                8,  100.00, true),
(gen_random_uuid(), NULL, 'Alkaline Phosphatase',          'ALP',     'Liver',         'U/L',    '44-147',               8,  100.00, true),
(gen_random_uuid(), NULL, 'Total Bilirubin',               'TBILI',   'Liver',         'mg/dL',  '0.1-1.2',              8,  100.00, true),
(gen_random_uuid(), NULL, 'Albumin',                       'ALB',     'Chemistry',     'g/dL',   '3.5-5.0',              8,  90.00,  true),
(gen_random_uuid(), NULL, 'Total Protein',                 'TP',      'Chemistry',     'g/dL',   '6.3-8.2',              8,  90.00,  true),

-- ─── Thyroid Function ───────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Thyroid Stimulating Hormone',   'TSH',     'Endocrinology', 'mIU/L',  '0.4-4.0',              24, 250.00, true),
(gen_random_uuid(), NULL, 'Free T4',                       'FT4',     'Endocrinology', 'ng/dL',  '0.8-1.8',              24, 200.00, true),
(gen_random_uuid(), NULL, 'Free T3',                       'FT3',     'Endocrinology', 'pg/mL',  '2.3-4.2',              24, 200.00, true),

-- ─── Diabetes Markers ───────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Hemoglobin A1c',                'HBA1C',   'Endocrinology', '%',      '<5.7 normal | 5.7-6.4 prediabetes | >=6.5 diabetes', 24, 300.00, true),
(gen_random_uuid(), NULL, 'Fasting Insulin',               'INS',     'Endocrinology', 'uIU/mL', '2.6-24.9',            24, 250.00, true),

-- ─── Coagulation ────────────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Prothrombin Time',              'PT',      'Coagulation',   'seconds','11-13.5',              4,  150.00, true),
(gen_random_uuid(), NULL, 'International Normalised Ratio','INR',     'Coagulation',   'ratio',  '0.8-1.1',              4,  150.00, true),
(gen_random_uuid(), NULL, 'Activated Partial Thromboplastin Time', 'APTT', 'Coagulation', 'seconds', '25-35',           4,  150.00, true),

-- ─── Cardiac Markers ────────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Troponin I',                    'TROP_I',  'Cardiology',    'ng/mL',  '<0.04',                2,  400.00, true),
(gen_random_uuid(), NULL, 'Creatine Kinase MB',            'CK_MB',   'Cardiology',    'ng/mL',  '<6.3',                 4,  350.00, true),
(gen_random_uuid(), NULL, 'Brain Natriuretic Peptide',     'BNP',     'Cardiology',    'pg/mL',  '<100',                 6,  450.00, true),

-- ─── Urinalysis ─────────────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Urinalysis Complete',           'UA',      'Urinalysis',    'panel',  'See individual components', 2, 150.00, true),
(gen_random_uuid(), NULL, 'Urine Protein',                 'UPROT',   'Urinalysis',    'mg/dL',  'Negative',             2,  100.00, true),
(gen_random_uuid(), NULL, 'Urine Glucose',                 'UGLU',    'Urinalysis',    'mg/dL',  'Negative',             2,  100.00, true),
(gen_random_uuid(), NULL, 'Urine pH',                      'UPH',     'Urinalysis',    'pH',     '4.5-8.0',              2,  80.00,  true),
(gen_random_uuid(), NULL, 'Urine Specific Gravity',        'USG',     'Urinalysis',    'ratio',  '1.001-1.035',          2,  80.00,  true),
(gen_random_uuid(), NULL, 'Urine Microalbumin',            'UMALB',   'Urinalysis',    'mg/g',   '<30',                  8,  200.00, true),

-- ─── Inflammatory / Infection Markers ──────────────────────────────────
(gen_random_uuid(), NULL, 'C-Reactive Protein',            'CRP',     'Immunology',    'mg/L',   '<10',                  6,  200.00, true),
(gen_random_uuid(), NULL, 'Erythrocyte Sedimentation Rate','ESR',     'Hematology',    'mm/hr',  'M: 0-15 | F: 0-20',    4,  150.00, true),
(gen_random_uuid(), NULL, 'Procalcitonin',                 'PCT',     'Immunology',    'ng/mL',  '<0.1',                 6,  350.00, true),
(gen_random_uuid(), NULL, 'Ferritin',                      'FERR',    'Chemistry',     'ng/mL',  'M: 24-336 | F: 11-307', 24, 200.00, true),

-- ─── Vitamins & Minerals ─────────────────────────────────────────────────
(gen_random_uuid(), NULL, 'Vitamin D 25-OH',               'VIT_D',   'Chemistry',     'ng/mL',  '30-100',               24, 300.00, true),
(gen_random_uuid(), NULL, 'Vitamin B12',                   'B12',     'Chemistry',     'pg/mL',  '200-900',              24, 250.00, true),
(gen_random_uuid(), NULL, 'Folate',                        'FOL',     'Chemistry',     'ng/mL',  '>3.0',                 24, 200.00, true),
(gen_random_uuid(), NULL, 'Iron',                          'FE',      'Chemistry',     'ug/dL',  'M: 65-175 | F: 50-170', 24, 180.00, true),
(gen_random_uuid(), NULL, 'Total Iron Binding Capacity',   'TIBC',    'Chemistry',     'ug/dL',  '250-370',              24, 180.00, true)

ON CONFLICT (code) DO NOTHING;

COMMIT;
