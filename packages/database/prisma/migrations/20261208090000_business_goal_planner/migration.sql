-- Optional versioned service-goal inputs. Existing scenarios keep NULL and use legacy calculations.
ALTER TABLE "business_goal_scenarios" ADD COLUMN IF NOT EXISTS "planner" JSONB;
