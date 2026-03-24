import { ApolloClient, InMemoryCache, HttpLink, ApolloLink, concat, GraphQLWsLink, split } from '@apollo/client'
import { getMainDefinition } from '@apollo/client/utilities'
import { useAuthStore } from './auth'

const httpLink = new HttpLink({
  uri: '/graphql',
  credentials: 'include',
})

const authLink = new ApolloLink((operation, forward) => {
  const token = useAuthStore.getState().token

  operation.setContext({
    headers: {
      authorization: token ? `Bearer ${token}` : '',
    },
  })

  return forward(operation).map((response) => {
    const context = operation.getContext()
    const { response: networkResponse } = context

    if (networkResponse?.status === 401) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }

    return response
  })
})

const errorLink = new ApolloLink((operation, forward) => {
  return forward(operation).map((response) => {
    if (response.errors) {
      const authError = response.errors.some((error) =>
        error.message?.includes('Unauthorized')
      )

      if (authError) {
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }
    }

    return response
  })
})

export const apolloClient = new ApolloClient({
  ssrMode: typeof window === 'undefined',
  link: concat(authLink, concat(errorLink, httpLink)),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          tickets: {
            merge(existing = [], incoming) {
              return incoming
            },
          },
          assets: {
            merge(existing = [], incoming) {
              return incoming
            },
          },
          clients: {
            merge(existing = [], incoming) {
              return incoming
            },
          },
        },
      },
    },
  }),
})
