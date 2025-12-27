-- Update all existing mock tests to 90% passing score
UPDATE mock_tests SET "passingScore" = 90 WHERE "passingScore" != 90;
