do $$
declare
  respiratory_id uuid;
  renal_id uuid;
begin
  if exists (
    select 1 from public.decks
    where title in ('Respiratory System', 'Renal System')
  ) then
    raise exception 'Deck dengan judul tersebut sudah ada. Seed dibatalkan.';
  end if;

  insert into public.decks
    (title, description, category, visibility, status)
  values
    ('Respiratory System',
     'Essential respiratory anatomy and physiology.',
     'Pulmonology', 'public', 'published')
  returning id into respiratory_id;

  insert into public.decks
    (title, description, category, visibility, status)
  values
    ('Renal System',
     'Essential renal anatomy and kidney physiology.',
     'Nephrology', 'public', 'published')
  returning id into renal_id;

  insert into public.flashcards
    (deck_id, question, answer, explanation, position)
  values
    (respiratory_id, 'What is the primary muscle of quiet inspiration?',
     'Diaphragm.',
     'Diaphragm contraction increases thoracic volume and lowers intrathoracic pressure.', 1),

    (respiratory_id, 'Where does pulmonary gas exchange occur?',
     'Alveoli.',
     'Alveoli provide a large surface area and thin membrane for oxygen and carbon dioxide diffusion.', 2),

    (respiratory_id, 'Which cells produce pulmonary surfactant?',
     'Type II pneumocytes.',
     'Surfactant reduces alveolar surface tension and helps prevent alveolar collapse.', 3),

    (respiratory_id, 'What is the normal resting respiratory rate in adults?',
     '12–20 breaths per minute.',
     'This is the commonly accepted reference range for healthy resting adults.', 4),

    (respiratory_id, 'Which structure prevents food from entering the airway during swallowing?',
     'Epiglottis.',
     'The epiglottis helps cover the laryngeal inlet during swallowing.', 5),

    (renal_id, 'What is the functional unit of the kidney?',
     'Nephron.',
     'Each nephron performs filtration, reabsorption, and secretion.', 1),

    (renal_id, 'Where does blood filtration begin in the nephron?',
     'Glomerulus.',
     'The glomerular capillaries filter plasma into Bowman’s space.', 2),

    (renal_id, 'Which hormone increases water reabsorption in the collecting ducts?',
     'Antidiuretic hormone (ADH).',
     'ADH promotes aquaporin-2 insertion in collecting duct cells.', 3),

    (renal_id, 'Which part of the nephron reabsorbs the largest fraction of filtered sodium?',
     'Proximal convoluted tubule.',
     'The proximal tubule reabsorbs approximately 65% of filtered sodium and water.', 4),

    (renal_id, 'Which hormone stimulates red blood cell production?',
     'Erythropoietin.',
     'The kidneys release erythropoietin in response to reduced oxygen availability.', 5);
end $$;
