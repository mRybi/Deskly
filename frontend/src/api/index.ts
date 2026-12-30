// import type { ResourceType } from "./types";

export const RESERVATION_URL = "/api/reservations";



export const RESOURCES_URL = "/api/resources";
// export const GET_RESOURCES_BY_TYPE = (type: ResourceType) => `${RESOURCES_URL}?type=${type}`;
// export const GET_RESOURCES_BY_NAME = (name: string) => `${RESOURCES_URL}?search=${name}`;
export const GET_RESOURCES_BY_ID = (id: number) => `${RESOURCES_URL}/${id}`;