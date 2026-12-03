import { isAxiosError } from "axios";
import GroupService from "./GroupService";
import type { CreateGroupPayload, UpdateGroupPayload } from "./GroupService";
import API from "./axios";
import config from "../config/indexConfig";
import {
  FAILED_TO_CREATE_GROUP,
  groupPayloadFactory,
  groupResponseFactory,
  MOCK_BOARD_ID,
  MOCK_GROUP_ERROR,
} from "../test-utils/factories";

jest.mock("./axios");
jest.mock("axios", () => {
  const createInstance = () => ({
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  });
  return {
    __esModule: true,
    default: {
      create: jest.fn(createInstance),
    },
    isAxiosError: jest.fn(),
    create: jest.fn(createInstance),
  };
});

const mockedAPI = API as jest.Mocked<typeof API>;
const mockedIsAxiosError = isAxiosError as jest.MockedFunction<typeof isAxiosError>;

describe("GroupService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createGroup", () => {
    const boardId = MOCK_BOARD_ID;
    const groupPayload: CreateGroupPayload = groupPayloadFactory();

    it("successfully creates a group", async () => {
      const responseData = groupResponseFactory();

      mockedAPI.post.mockResolvedValueOnce({ data: responseData });

      const result = await GroupService.createGroup(boardId, groupPayload);

      expect(mockedAPI.post).toHaveBeenCalledWith(
        `${config.baseURLs.boardTaskService}${config.endpoints.boards}/${boardId}/groups`,
        groupPayload,
      );
      expect(result).toEqual(responseData);
    });

    it("throws an error with message from response on failure", async () => {
      mockedIsAxiosError.mockReturnValueOnce(true);
      mockedAPI.post.mockRejectedValueOnce({
        response: {
          data: { message: MOCK_GROUP_ERROR },
        },
      });

      await expect(GroupService.createGroup(boardId, groupPayload)).rejects.toThrow(
        MOCK_GROUP_ERROR,
      );
    });

    it("throws a default error message when no axios message exists", async () => {
      mockedIsAxiosError.mockReturnValueOnce(true);
      mockedAPI.post.mockRejectedValueOnce({
        response: {
          data: null,
        },
      });

      await expect(GroupService.createGroup(boardId, groupPayload)).rejects.toThrow(
        FAILED_TO_CREATE_GROUP,
      );
    });
  });

  describe("getGroups", () => {
    const boardId = MOCK_BOARD_ID;

    it("fetches and returns the groups for a board", async () => {
      const responseData = [groupResponseFactory(), groupResponseFactory()];
      mockedAPI.get.mockResolvedValueOnce({ data: responseData });

      await expect(GroupService.getGroups(boardId)).resolves.toEqual(responseData);

      expect(mockedAPI.get).toHaveBeenCalledWith(
        `${config.baseURLs.boardTaskService}${config.endpoints.boards}/${boardId}/groups`,
      );
    });

    it("propagates a failure when groups cannot be loaded", async () => {
      const error = new Error(MOCK_GROUP_ERROR);
      mockedAPI.get.mockRejectedValueOnce(error);

      await expect(GroupService.getGroups(boardId)).rejects.toThrow(
        "Failed to load groups",
      );
    });
  });

  describe("updateGroup", () => {
    const boardId = MOCK_BOARD_ID;
    const groupId = groupResponseFactory().groupId;
    const payload: UpdateGroupPayload = { groupName: "Updated group" };

    it("patches a group and returns the updated group", async () => {
      const responseData = groupResponseFactory({ groupId, ...payload });
      mockedAPI.patch.mockResolvedValueOnce({ data: responseData });

      await expect(
        GroupService.updateGroup(boardId, groupId, payload),
      ).resolves.toEqual(responseData);

      expect(mockedAPI.patch).toHaveBeenCalledWith(
        `${config.baseURLs.boardTaskService}${config.endpoints.boards}/${boardId}/groups/${groupId}`,
        payload,
      );
    });

    it("propagates a failure when a group cannot be updated", async () => {
      const error = new Error(MOCK_GROUP_ERROR);
      mockedAPI.patch.mockRejectedValueOnce(error);

      await expect(
        GroupService.updateGroup(boardId, groupId, payload),
      ).rejects.toThrow(MOCK_GROUP_ERROR);
    });
  });

  describe("deleteGroup", () => {
    const boardId = MOCK_BOARD_ID;
    const groupId = groupResponseFactory().groupId;

    it("deletes a group", async () => {
      mockedAPI.delete.mockResolvedValueOnce({});

      await expect(GroupService.deleteGroup(boardId, groupId)).resolves.toBeUndefined();

      expect(mockedAPI.delete).toHaveBeenCalledWith(
        `${config.baseURLs.boardTaskService}${config.endpoints.boards}/${boardId}/groups/${groupId}`,
      );
    });

    it("propagates a failure when a group cannot be deleted", async () => {
      const error = new Error(MOCK_GROUP_ERROR);
      mockedAPI.delete.mockRejectedValueOnce(error);

      await expect(GroupService.deleteGroup(boardId, groupId)).rejects.toThrow(
        MOCK_GROUP_ERROR,
      );
    });
  });
});
