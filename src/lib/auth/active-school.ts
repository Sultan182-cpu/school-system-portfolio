type MembershipWithSchoolId = {
  school_id: string;
};

export function selectActiveMembership<T extends MembershipWithSchoolId>(
  memberships: readonly T[],
  preferredSchoolId: string | null,
): T | null {
  if (memberships.length === 0) {
    return null;
  }

  return (
    memberships.find(
      (membership) => membership.school_id === preferredSchoolId,
    ) ??
    memberships[0] ??
    null
  );
}
