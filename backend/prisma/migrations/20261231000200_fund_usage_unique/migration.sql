-- One row per category in the use of funds of a round (the service already refuses duplicates;
-- this makes the database refuse them too, for two requests at the same moment).
CREATE UNIQUE INDEX "fund_usage_round_id_category_key" ON "fund_usage"("round_id", "category");
