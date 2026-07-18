import { canViewRequest } from "@/lib/auth/policy";
import { User } from "@/lib/domain/types";
import { readDatabase } from "@/lib/data/store";
import { getCurrentAssignment } from "@/lib/services/workflow-service";
import { isPastDue } from "@/lib/utils/format";

export async function getDashboardData(user: User) {
  const db = await readDatabase();
  const visibleRequests = db.requests.filter((request) => canViewRequest(user, request, db));
  const myAssignments = db.approvals.filter(
    (approval) =>
      approval.status === "PENDING" &&
      (approval.assignedToUserId === user.id || approval.originalAssigneeId === user.id),
  );

  return {
    totalVisibleRequests: visibleRequests.length,
    draftCount: visibleRequests.filter((request) => request.status === "DRAFT").length,
    inReviewCount: visibleRequests.filter((request) => request.status === "IN_REVIEW").length,
    approvedCount: visibleRequests.filter((request) => request.status === "APPROVED").length,
    overdueCount: visibleRequests.filter(
      (request) => request.status === "IN_REVIEW" && isPastDue(request.dueAt),
    ).length,
    myPendingApprovals: myAssignments
      .map((approval) => {
        const request = db.requests.find((candidate) => candidate.id === approval.requestId);

        if (!request) {
          return undefined;
        }

        return {
          approval,
          request,
          requester: db.users.find((candidate) => candidate.id === request.requesterId),
        };
      })
      .filter(Boolean)
      .slice(0, 5),
    recentRequests: visibleRequests
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .slice(0, 6)
      .map((request) => ({
        request,
        currentAssignment: getCurrentAssignment(request.id, db),
      })),
    notifications: db.notifications
      .filter((notification) => notification.userId === user.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, 5),
  };
}

