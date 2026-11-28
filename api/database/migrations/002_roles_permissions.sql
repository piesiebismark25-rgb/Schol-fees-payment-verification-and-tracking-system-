-- 002: system roles, permissions and the default role → permission matrix (Spec Part 2).
-- This is reference data the system needs to run, not demo data.

INSERT INTO roles (slug, name, description, is_staff) VALUES
('super_admin',      'Super Administrator',        'Full system administration, configuration and user management.', 1),
('head_of_accounts', 'Head of Accounts',           'Oversees the Accounts Office; approves adjustments, reversals and reconciliations.', 1),
('accounts_officer', 'Accounts Officer',           'Day-to-day billing, payment recording, verification and receipts.', 1),
('bank_officer',     'Bank Verification Officer',  'Confirms assigned payment references only. No access to reports or administration.', 1),
('auditor',          'Auditor',                    'Read-only access to transactions, reports, reconciliation and the audit trail.', 1),
('student',          'Student',                    'Views own fee account, payments, receipts and statements.', 0);

INSERT INTO permissions (slug, module, description) VALUES
('dashboard.view',          'dashboard',      'View the Accounts Office dashboard'),
('users.view',              'users',          'View user accounts'),
('users.manage',            'users',          'Create, edit, activate and deactivate user accounts; issue password resets'),
('roles.view',              'users',          'View roles and their permissions'),
('settings.view',           'settings',       'View institution and system settings'),
('settings.manage',         'settings',       'Change institution and system settings'),
('audit.view',              'audit',          'View the audit trail'),
('academic.view',           'academic',       'View departments, programmes, levels, academic years and semesters'),
('academic.manage',         'academic',       'Manage departments, programmes, levels, academic years and semesters'),
('students.view',           'students',       'Search and view student records'),
('students.manage',         'students',       'Create, edit and import student records'),
('fees.view',               'fees',           'View fee categories and fee structures'),
('fees.manage',             'fees',           'Create and amend fee categories and fee structures'),
('invoices.view',           'billing',        'View student invoices and fee assessments'),
('invoices.manage',         'billing',        'Generate invoices and fee assessments'),
('adjustments.request',     'billing',        'Request scholarships, waivers, discounts and corrections'),
('adjustments.approve',     'billing',        'Approve or reject fee adjustments'),
('payments.view',           'payments',       'View payment records'),
('payments.record',         'payments',       'Record payments received through approved channels'),
('payments.verify',         'payments',       'Verify or reject pending payments against trusted evidence'),
('payments.confirm_assigned','payments',      'Confirm assigned payment references (bank officer)'),
('reversals.request',       'payments',       'Request reversal or refund of a verified payment'),
('reversals.approve',       'payments',       'Approve or reject reversal and refund requests'),
('receipts.view',           'payments',       'View and download receipts'),
('reconciliation.view',     'reconciliation', 'View bank reconciliation batches and results'),
('reconciliation.manage',   'reconciliation', 'Import bank statements and resolve discrepancies'),
('reconciliation.approve',  'reconciliation', 'Approve reconciliation batches'),
('reports.view',            'reports',        'View financial reports'),
('reports.export',          'reports',        'Export financial reports'),
('notifications.send',      'notifications',  'Send official notices'),
('integrations.manage',     'integrations',   'Configure bank, payment gateway and SMS integrations'),
('portal.self',             'portal',         'Student self-service: own account, payments, receipts and statement');

-- Super Administrator: everything except the student portal.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'super_admin' AND p.slug <> 'portal.self' AND p.slug <> 'payments.confirm_assigned';

-- Head of Accounts
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'head_of_accounts' AND p.slug IN (
  'dashboard.view','users.view','roles.view','settings.view','audit.view','academic.view',
  'students.view','fees.view','fees.manage','invoices.view','invoices.manage',
  'adjustments.request','adjustments.approve','payments.view','payments.verify',
  'reversals.request','reversals.approve','receipts.view',
  'reconciliation.view','reconciliation.manage','reconciliation.approve',
  'reports.view','reports.export','notifications.send');

-- Accounts Officer
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'accounts_officer' AND p.slug IN (
  'dashboard.view','academic.view','students.view','students.manage','fees.view',
  'invoices.view','invoices.manage','adjustments.request','payments.view','payments.record',
  'payments.verify','reversals.request','receipts.view','reconciliation.view',
  'reconciliation.manage','reports.view','reports.export');

-- Bank Verification Officer: only the scoped confirmation function.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'bank_officer' AND p.slug IN ('payments.confirm_assigned');

-- Auditor: read-only.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'auditor' AND p.slug IN (
  'dashboard.view','users.view','roles.view','settings.view','audit.view','academic.view',
  'students.view','fees.view','invoices.view','payments.view','receipts.view',
  'reconciliation.view','reports.view','reports.export');

-- Student
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'student' AND p.slug IN ('portal.self');

-- Institution defaults (to be replaced with the college's official details in Phase 2).
INSERT INTO settings (setting_key, value_json) VALUES
('institution.name',        '"Nursing and Midwifery Training College"'),
('institution.short_name',  '""'),
('institution.address',     '""'),
('institution.phone',       '""'),
('institution.email',       '""'),
('institution.logo_path',   '"/logo.png"'),
('security.session_idle_minutes',     '30'),
('security.session_absolute_hours',   '8'),
('security.lockout_threshold',        '5'),
('security.lockout_minutes',          '15');
