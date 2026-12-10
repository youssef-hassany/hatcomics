import { useUpdateUser } from "@/hooks/user/useUpdateUserData";
import { UserProfile } from "@/types/User";
import React, { useState } from "react";
import { toast } from "sonner";
import { Modal } from "../ui/modal";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useCheckUsername } from "@/hooks/user/useCheckUsername";
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";

interface Props {
  user: UserProfile;
  isEditProfileOpen: boolean;
  setIsEditProfileOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const EditProfileModal = ({
  user,
  isEditProfileOpen,
  setIsEditProfileOpen,
}: Props) => {
  const router = useRouter();

  const { mutateAsync: updateUser, isPending } = useUpdateUser();

  const [formFields, setFormFields] = useState({
    fullName: user.fullname,
    username: user.username,
    bio: user.bio,
  });

  const usernameDebounce = useDebounce(formFields.username);
  const { data, isLoading: isCheckingUsername } =
    useCheckUsername(usernameDebounce);

  // Track if username has changed from original
  const isUsernameChanged = formFields.username !== user.username;
  const isUsernameValid = !isUsernameChanged || data?.status === "success";
  const showUsernameError = isUsernameChanged && data?.status === "error";
  const showUsernameSuccess = isUsernameChanged && data?.status === "success";
  const showUsernameLoading = isUsernameChanged && isCheckingUsername;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormFields((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent submission if username is invalid
    if (!isUsernameValid) {
      toast.error("That username is taken or invalid. Pick another one.");
      return;
    }

    const usernameRegex = /^[a-zA-Z0-9._]{1,20}$/;

    if (!usernameRegex.test(formFields.username)) {
      toast.error("Username must only contain letters, numbers, '.' and '_'");
      return;
    }

    try {
      const body = {
        username: user.username,
        payload: {
          newUsername: formFields.username,
          fullName: formFields.fullName,
          bio: formFields.bio,
        },
      };

      await updateUser(body);
      toast.success("Profile updated");
      setIsEditProfileOpen(false);
      router.replace(`/profile/${formFields.username}`);
    } catch (error) {
      toast.error("Couldn't save your profile. Try again.");
      console.error(error);
    }
  };

  return (
    <Modal
      isOpen={isEditProfileOpen}
      onClose={() => setIsEditProfileOpen(false)}
      title="Edit profile"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          id="profile-username"
          name="username"
          label="Username"
          value={formFields.username}
          onChange={handleChange}
          required
          autoComplete="username"
          error={showUsernameError ? data?.message : undefined}
          helperText={
            showUsernameSuccess
              ? data?.message
              : "Letters, numbers, '.' and '_' only, up to 20 characters."
          }
          rightIcon={
            showUsernameLoading ? (
              <span className="block h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent motion-reduce:animate-none" />
            ) : showUsernameSuccess ? (
              <Check className="h-5 w-5 text-green-700" strokeWidth={3} aria-hidden="true" />
            ) : undefined
          }
        />

        <Input
          id="profile-fullname"
          name="fullName"
          label="Full name"
          value={formFields.fullName}
          onChange={handleChange}
          required
          autoComplete="name"
        />

        <Input
          id="profile-bio"
          name="bio"
          label="Bio"
          value={formFields.bio}
          onChange={handleChange}
          required
          placeholder="A line about you and what you read"
        />

        <div className="flex flex-col-reverse gap-4 pt-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            type="button"
            onClick={() => setIsEditProfileOpen(false)}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={!isUsernameValid || isCheckingUsername}
            isLoading={isPending}
            shadow="light"
          >
            {isCheckingUsername ? "Checking…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditProfileModal;
