import {
  APPLICATION_IFRAME_CONTRACT_VERSION,
  type ApplicationIframeLaunchHints,
} from '@autobyteus/application-sdk-contracts'
import {
  appendApplicationIframeLaunchHints,
  resolveApplicationAssetUrl,
} from '~/utils/application/applicationAssetUrl'

export {
  doesApplicationHostOriginMatch,
  normalizeApplicationHostOrigin,
} from '@autobyteus/application-sdk-contracts'

/** One launch of an application page. The page runs in an opaque origin, so the host knows it by its window. */
export type ApplicationIframeLaunchDescriptor = {
  applicationId: string
  /** The node's page path of this application; the bootstrap transport is built from it. */
  pagePath: string
  entryHtmlUrl: string
  normalizedHostOrigin: string
  contractVersion: typeof APPLICATION_IFRAME_CONTRACT_VERSION
  iframeLaunchId: string
}

export type ApplicationIframeLaunchDescriptorInputs = {
  applicationId: string
  /** The page path from the node's page descriptor; the bootstrap transport is built from it. */
  pagePath: string
  /** The page's entry file under its page path (REST-base-relative), from the same descriptor. */
  entryAssetPath: string
  restBaseUrl: string
  normalizedHostOrigin: string
  contractVersion?: typeof APPLICATION_IFRAME_CONTRACT_VERSION
}

export const areApplicationIframeDescriptorInputsEqual = (
  left: ApplicationIframeLaunchDescriptorInputs | null,
  right: ApplicationIframeLaunchDescriptorInputs | null,
): boolean => (
  left?.applicationId === right?.applicationId
  && left?.pagePath === right?.pagePath
  && left?.entryAssetPath === right?.entryAssetPath
  && left?.restBaseUrl === right?.restBaseUrl
  && left?.normalizedHostOrigin === right?.normalizedHostOrigin
  && (left?.contractVersion ?? APPLICATION_IFRAME_CONTRACT_VERSION)
    === (right?.contractVersion ?? APPLICATION_IFRAME_CONTRACT_VERSION)
)

export const createApplicationIframeLaunchId = (
  applicationId: string,
  generation: number,
): string => `${applicationId}::iframe-launch-${generation}`

export const buildApplicationIframeLaunchDescriptor = (
  inputs: ApplicationIframeLaunchDescriptorInputs,
  iframeLaunchId: string,
): ApplicationIframeLaunchDescriptor => {
  return {
    applicationId: inputs.applicationId,
    pagePath: inputs.pagePath,
    entryHtmlUrl: resolveApplicationAssetUrl(inputs.entryAssetPath, inputs.restBaseUrl),
    normalizedHostOrigin: inputs.normalizedHostOrigin,
    contractVersion: inputs.contractVersion ?? APPLICATION_IFRAME_CONTRACT_VERSION,
    iframeLaunchId,
  }
}

export const buildApplicationIframeLaunchHints = (
  descriptor: ApplicationIframeLaunchDescriptor,
): ApplicationIframeLaunchHints => ({
  contractVersion: descriptor.contractVersion,
  applicationId: descriptor.applicationId,
  iframeLaunchId: descriptor.iframeLaunchId,
  hostOrigin: descriptor.normalizedHostOrigin,
})

export const buildApplicationIframeSrc = (
  descriptor: ApplicationIframeLaunchDescriptor,
): string => appendApplicationIframeLaunchHints(
  descriptor.entryHtmlUrl,
  buildApplicationIframeLaunchHints(descriptor),
)
