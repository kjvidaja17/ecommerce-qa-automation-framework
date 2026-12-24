import type {
  APIRequestContext,
  APIResponse,
} from '@playwright/test';

export interface GraphQLRequest {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
}

export interface GraphQLError {
  message: string;
  extensions?: Record<string, unknown>;
}

export interface GraphQLResponse<TData> {
  data?: TData | null;
  errors?: GraphQLError[];
  extensions?: Record<string, unknown>;
}

export interface GraphQLResult<TData> {
  httpResponse: APIResponse;
  body: GraphQLResponse<TData>;
}

export async function executeGraphQL<TData>(
  request: APIRequestContext,
  payload: GraphQLRequest,
): Promise<GraphQLResult<TData>> {
  const token = process.env.SALEOR_API_TOKEN;

  const httpResponse = await request.post('/graphql/', {
    data: payload,
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : undefined,
  });

  let body: GraphQLResponse<TData>;

  try {
    body = (await httpResponse.json()) as GraphQLResponse<TData>;
  } catch {
    throw new Error(
      `GraphQL endpoint returned a non-JSON response. HTTP status: ${httpResponse.status()}`,
    );
  }

  return {
    httpResponse,
    body,
  };
}
