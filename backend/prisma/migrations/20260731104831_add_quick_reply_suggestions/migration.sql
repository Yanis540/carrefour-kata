-- AlterTable
ALTER TABLE "keyword_rules" ADD COLUMN     "suggestions" TEXT[];

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "suggestions" TEXT[];
