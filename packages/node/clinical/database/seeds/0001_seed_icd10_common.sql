-- Seed: 0001_seed_icd10_common
-- Description: Common ICD-10 codes for development/testing
--   Covers respiratory (J00-J99), infectious (A00-B99), circulatory (I00-I99),
--   endocrine (E00-E99), musculoskeletal (M00-M99), and general symptoms (R00-R99)

INSERT INTO icd10_codes (code, description, category) VALUES
-- ── Respiratory (J00–J99) ─────────────────────────────────────────────────
('J00',  'Acute nasopharyngitis [common cold]',                          'Respiratory'),
('J02.9','Acute pharyngitis, unspecified',                               'Respiratory'),
('J03.90','Acute tonsillitis, unspecified',                              'Respiratory'),
('J06.9','Acute upper respiratory infection, unspecified',               'Respiratory'),
('J10.1','Influenza with other respiratory manifestations, seasonal',    'Respiratory'),
('J11.1','Influenza with other respiratory manifestations, virus not identified', 'Respiratory'),
('J18.9','Pneumonia, unspecified organism',                              'Respiratory'),
('J20.9','Acute bronchitis, unspecified',                                'Respiratory'),
('J22',  'Unspecified acute lower respiratory infection',                'Respiratory'),
('J30.1','Allergic rhinitis due to pollen',                              'Respiratory'),
('J30.9','Allergic rhinitis, unspecified',                               'Respiratory'),
('J40',  'Bronchitis, not specified as acute or chronic',                'Respiratory'),
('J45.901','Unspecified asthma, uncomplicated',                          'Respiratory'),
('J44.1','Chronic obstructive pulmonary disease with acute exacerbation','Respiratory'),
('J96.00','Acute respiratory failure, unspecified whether with hypoxia or hypercapnia', 'Respiratory'),

-- ── Infectious & Parasitic (A00–B99) ────────────────────────────────────
('A09',  'Other and unspecified gastroenteritis and colitis of infectious origin', 'Infectious'),
('A15.0','Tuberculosis of lung',                                         'Infectious'),
('A37.00','Whooping cough due to Bordetella pertussis without pneumonia', 'Infectious'),
('A41.9','Sepsis, unspecified organism',                                 'Infectious'),
('A49.9','Bacterial infection, unspecified',                             'Infectious'),
('B01.9','Varicella without complication',                               'Infectious'),
('B02.9','Zoster without complication',                                  'Infectious'),
('B34.9','Viral infection, unspecified',                                 'Infectious'),
('B97.89','Other viral agents as the cause of diseases classified elsewhere', 'Infectious'),
('A08.0','Rotaviral enteritis',                                          'Infectious'),

-- ── Circulatory (I00–I99) ────────────────────────────────────────────────
('I10',  'Essential (primary) hypertension',                             'Circulatory'),
('I11.9','Hypertensive heart disease without heart failure',             'Circulatory'),
('I20.9','Angina pectoris, unspecified',                                 'Circulatory'),
('I21.9','Acute myocardial infarction, unspecified',                     'Circulatory'),
('I25.10','Atherosclerotic heart disease of native coronary artery without angina pectoris', 'Circulatory'),
('I48.91','Unspecified atrial fibrillation',                             'Circulatory'),
('I50.9','Heart failure, unspecified',                                   'Circulatory'),
('I63.9','Cerebral infarction, unspecified',                             'Circulatory'),

-- ── Endocrine & Metabolic (E00–E99) ─────────────────────────────────────
('E11.9','Type 2 diabetes mellitus without complications',               'Endocrine'),
('E11.65','Type 2 diabetes mellitus with hyperglycemia',                 'Endocrine'),
('E10.9','Type 1 diabetes mellitus without complications',               'Endocrine'),
('E78.5','Hyperlipidemia, unspecified',                                  'Endocrine'),
('E66.9','Obesity, unspecified',                                         'Endocrine'),
('E03.9','Hypothyroidism, unspecified',                                  'Endocrine'),
('E05.90','Thyrotoxicosis, unspecified, without thyrotoxic crisis or storm', 'Endocrine'),

-- ── Musculoskeletal (M00–M99) ────────────────────────────────────────────
('M54.5','Low back pain',                                                'Musculoskeletal'),
('M54.2','Cervicalgia',                                                  'Musculoskeletal'),
('M79.3','Panniculitis, unspecified',                                    'Musculoskeletal'),
('M25.511','Pain in right shoulder',                                     'Musculoskeletal'),
('M17.11','Primary osteoarthritis, right knee',                          'Musculoskeletal'),
('M06.9','Rheumatoid arthritis, unspecified',                            'Musculoskeletal'),

-- ── Symptoms & Signs (R00–R99) ───────────────────────────────────────────
('R05.9','Cough, unspecified',                                           'Symptoms'),
('R06.00','Dyspnea, unspecified',                                        'Symptoms'),
('R07.9','Chest pain, unspecified',                                      'Symptoms'),
('R10.9','Unspecified abdominal pain',                                   'Symptoms'),
('R51.9','Headache, unspecified',                                        'Symptoms'),
('R50.9','Fever, unspecified',                                           'Symptoms'),
('R11.2','Nausea with vomiting, unspecified',                            'Symptoms'),
('R63.0','Anorexia',                                                     'Symptoms'),
('R73.09','Other abnormal glucose',                                      'Symptoms')

ON CONFLICT (code) DO NOTHING;
