const { ObjectId } = require("mongodb");

const creatorRequests = [];
const approvedCreators = new Set();
const contests = [];
const users = [];

function upsertLocalUser(data) {
  const email = String(data?.email || "").toLowerCase();
  if (!email) return null;

  const existingIndex = users.findIndex((user) => user.email === email);
  const nextUser = {
    name: data?.name || "",
    email,
    photo: data?.photo || "",
    role: data?.role || "user",
    bio: data?.bio || "",
    participatedContests: Array.isArray(data?.participatedContests) ? data.participatedContests : [],
    wonContests: Array.isArray(data?.wonContests) ? data.wonContests : [],
    updatedAt: new Date(),
    createdAt: data?.createdAt || new Date(),
  };

  if (existingIndex === -1) {
    users.push(nextUser);
    return nextUser;
  }

  users[existingIndex] = {
    ...users[existingIndex],
    ...nextUser,
    createdAt: users[existingIndex].createdAt || nextUser.createdAt,
  };

  return users[existingIndex];
}

function updateLocalUserRole(email, role) {
  const normalized = String(email || "").toLowerCase();
  const index = users.findIndex((user) => user.email === normalized);
  if (index === -1) return null;

  users[index] = {
    ...users[index],
    role,
    updatedAt: new Date(),
  };
  return users[index];
}

function createLocalContest(data) {
  const contest = {
    _id: new ObjectId().toString(),
    ...data,
    createdAt: data.createdAt || new Date(),
    updatedAt: new Date(),
  };

  contests.unshift(contest);
  return contest;
}

function updateLocalContest(id, updates) {
  const index = contests.findIndex((contest) => contest._id === id);
  if (index === -1) return null;

  contests[index] = {
    ...contests[index],
    ...updates,
    updatedAt: new Date(),
  };

  return contests[index];
}

function deleteLocalContest(id) {
  const index = contests.findIndex((contest) => contest._id === id);
  if (index === -1) return false;

  contests.splice(index, 1);
  return true;
}

function createLocalCreatorRequest(data) {
  const request = {
    _id: new ObjectId().toString(),
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  creatorRequests.unshift(request);
  return request;
}

function updateLocalCreatorRequest(id, updates) {
  const index = creatorRequests.findIndex((r) => r._id === id);
  if (index === -1) return null;

  creatorRequests[index] = {
    ...creatorRequests[index],
    ...updates,
    updatedAt: new Date(),
  };

  return creatorRequests[index];
}

module.exports = {
  creatorRequests,
  approvedCreators,
  contests,
  users,
  upsertLocalUser,
  updateLocalUserRole,
  createLocalContest,
  updateLocalContest,
  deleteLocalContest,
  createLocalCreatorRequest,
  updateLocalCreatorRequest,
};
