-- 004: institution identity from the college crest (Kwapong Nursing Training College, est. 2015).
-- Only replaces the generic placeholders from 002/003, never values an administrator has set.

UPDATE settings SET value_json = '"Kwapong Nursing Training College"'
WHERE setting_key = 'institution.name' AND value_json = '"Nursing and Midwifery Training College"';

UPDATE settings SET value_json = '"KNTC"'
WHERE setting_key = 'institution.short_name' AND value_json = '""';

UPDATE settings SET value_json = '"Disciplina Opus et Eventus"'
WHERE setting_key = 'institution.motto' AND value_json = '""';

-- Cropped crest (web/public/crest.png) replaces the full-page logo scan.
UPDATE settings SET value_json = '"/crest.png"'
WHERE setting_key = 'institution.logo_path' AND value_json = '"/logo.png"';
