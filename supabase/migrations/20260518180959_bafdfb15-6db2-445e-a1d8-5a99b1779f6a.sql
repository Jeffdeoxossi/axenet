-- Unique constraint for attendance upserts
ALTER TABLE public.attendance
  ADD CONSTRAINT attendance_gira_member_unique UNIQUE (gira_id, member_id);

-- Auto-create profile on new auth user
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();