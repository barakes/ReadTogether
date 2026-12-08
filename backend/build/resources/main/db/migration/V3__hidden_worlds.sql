-- The worlds the parent hid from a child's home screen, comma-separated ("spell,order").
-- Empty: every world shows. NULL: never set on the server (a device may still have a choice from before).
ALTER TABLE children ADD COLUMN hidden_worlds VARCHAR(100);
