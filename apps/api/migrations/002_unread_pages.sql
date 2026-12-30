-- Pages that only hold a picture (scans). Nothing on them can be found or cited.
ALTER TABLE documents ADD COLUMN unread_pages int[] NOT NULL DEFAULT '{}';
