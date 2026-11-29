-- Seed data for ChemVerse Curriculum & Scientific Reference Provenance
INSERT INTO curriculum_versions (id, board, academic_year, textbook_edition, source_citation, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Tamil Nadu State Board (SCERT · Samacheer Kalvi)',
  '2025-2026',
  'Revised Samacheer Kalvi Higher Secondary Edition (2018 Framework · 2024-25 Print)',
  'State Council of Educational Research and Training (SCERT), Chennai, Tamil Nadu',
  TRUE
) ON CONFLICT DO NOTHING;

INSERT INTO reference_sources (id, dataset_name, authority, citation) VALUES
  ('iupac-2021', 'Periodic Table & Standard Atomic Weights', 'IUPAC', 'Pure Appl. Chem. 2021 Standard Atomic Weights of the Elements'),
  ('nist-asd', 'Electronic Configurations & Ionization Energies', 'NIST', 'NIST Atomic Spectra Database (ver. 5.11)'),
  ('pubchem-3d', '3D Molecular Coordinates & Geometries', 'PubChem / NCBI', 'PubChem Compound Database CIDs 222, 241, 280, 297, 962, 6325, 6326, 6356, 17358, 24637, 24819, 123338'),
  ('scert-tn', 'Higher Secondary Class 11 & 12 Chemistry Syllabus', 'TN SCERT', 'Tamil Nadu Samacheer Kalvi Higher Secondary Chemistry Volumes I & II')
ON CONFLICT (id) DO NOTHING;
