-- 为已有档案分配序号，新档案由同一个序列分配。
ALTER TABLE "profiles" ADD COLUMN "player_number" serial NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_player_number_uq" ON "profiles" ("player_number");
