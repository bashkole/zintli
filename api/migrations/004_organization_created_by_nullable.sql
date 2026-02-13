-- Allow organization to be created without a creator (for public signup); creator is set after user is created
ALTER TABLE organizations
ALTER COLUMN created_by DROP NOT NULL;
