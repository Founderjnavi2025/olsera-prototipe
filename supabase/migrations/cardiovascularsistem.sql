DO $$
DECLARE
  v_deck_id UUID;
BEGIN
  SELECT id INTO v_deck_id
  FROM public.decks
  WHERE title = 'Cardiovascular System'
  LIMIT 1;

  IF v_deck_id IS NULL THEN
    INSERT INTO public.decks (
      title,
      description,
      category,
      visibility,
      status
    )
    VALUES (
      'Cardiovascular System',
      'Essential cardiovascular physiology and anatomy flashcards.',
      'Cardiology',
      'public',
      'published'
    )
    RETURNING id INTO v_deck_id;
  ELSE
    UPDATE public.decks
    SET status = 'published',
        visibility = 'public',
        updated_at = now()
    WHERE id = v_deck_id;
  END IF;

  INSERT INTO public.flashcards (
    deck_id, question, answer, explanation, position
  )
  SELECT
    v_deck_id, q.question, q.answer, q.explanation, q.position
  FROM (
    VALUES
      (1, 'What is the primary pacemaker of the human heart?',
          'Sinoatrial (SA) node.',
          'The SA node initiates spontaneous electrical impulses.'),
      (2, 'Which heart chamber pumps blood into the aorta?',
          'Left ventricle.',
          'The left ventricle pumps oxygenated blood into systemic circulation.'),
      (3, 'Which valve separates the left atrium and left ventricle?',
          'Mitral valve.',
          'The mitral valve prevents backflow into the left atrium.'),
      (4, 'What is the normal resting heart rate in adults?',
          '60–100 beats per minute.',
          'This is the commonly accepted resting adult heart-rate range.'),
      (5, 'Which vessels carry blood away from the heart?',
          'Arteries.',
          'Arteries carry blood away from the heart, regardless of oxygen content.')
  ) AS q(position, question, answer, explanation)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.flashcards f
    WHERE f.deck_id = v_deck_id
      AND f.position = q.position
  );
END $$;

SELECT
  d.title,
  d.status,
  COUNT(f.id) AS total_flashcards
FROM public.decks d
LEFT JOIN public.flashcards f ON f.deck_id = d.id
WHERE d.title = 'Cardiovascular System'
GROUP BY d.id, d.title, d.status;
