-- CreateTable
CREATE TABLE "paper" (
    "id" BIGSERIAL NOT NULL,
    "paper_name" VARCHAR(100) NOT NULL,
    "conference" VARCHAR(20),
    "year" INTEGER,
    "paper_url" VARCHAR(500),
    "remark" VARCHAR(500),
    "created_by" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "analyst" VARCHAR(50),

    CONSTRAINT "paper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "papertag" (
    "id" VARCHAR(36) NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "color" VARCHAR(20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "papertag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paper_to_tag" (
    "paper_id" BIGINT NOT NULL,
    "tag_id" VARCHAR(36) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paper_to_tag_pkey" PRIMARY KEY ("paper_id", "tag_id")
);

-- CreateTable
CREATE TABLE "paper_to_attachment" (
    "id" BIGSERIAL NOT NULL,
    "paper_id" BIGINT NOT NULL,
    "attachment_path" VARCHAR(500) NOT NULL,
    "attachment_name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paper_to_attachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "paper_paper_name_idx" ON "paper"("paper_name");

-- CreateIndex
CREATE INDEX "paper_conference_idx" ON "paper"("conference");

-- CreateIndex
CREATE INDEX "paper_year_idx" ON "paper"("year");

-- CreateIndex
CREATE INDEX "paper_created_by_idx" ON "paper"("created_by");

-- CreateIndex
CREATE INDEX "paper_created_at_idx" ON "paper"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "papertag_name_key" ON "papertag"("name");

-- CreateIndex
CREATE INDEX "papertag_name_idx" ON "papertag"("name");

-- CreateIndex
CREATE INDEX "paper_to_tag_paper_id_idx" ON "paper_to_tag"("paper_id");

-- CreateIndex
CREATE INDEX "paper_to_tag_tag_id_idx" ON "paper_to_tag"("tag_id");

-- CreateIndex
CREATE INDEX "paper_to_attachment_paper_id_idx" ON "paper_to_attachment"("paper_id");

-- AddForeignKey
ALTER TABLE "paper_to_tag" ADD CONSTRAINT "paper_to_tag_paper_id_fkey" FOREIGN KEY ("paper_id") REFERENCES "paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paper_to_tag" ADD CONSTRAINT "paper_to_tag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "papertag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paper_to_attachment" ADD CONSTRAINT "paper_to_attachment_paper_id_fkey" FOREIGN KEY ("paper_id") REFERENCES "paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;