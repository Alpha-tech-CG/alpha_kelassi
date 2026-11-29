import { Composition, type CalculateMetadataFunction } from 'remotion'
import {
  MEDIA_COMPOSITION_ID, MEDIA_RENDER_FPS, RENDER_DIMENSIONS, sceneTimeline, type CourseExplainerProps,
} from '@alpha-kelassi/types'
import { CourseExplainer } from './CourseExplainer'
import sample from '../sample-props.json'

/** Durée = titre + narration réelle de chaque scène + fin ; taille = format choisi. */
const calculateMetadata: CalculateMetadataFunction<CourseExplainerProps> = ({ props }) => {
  const { totalFrames } = sceneTimeline(props.scenes, MEDIA_RENDER_FPS)
  const dims = RENDER_DIMENSIONS[props.format] ?? RENDER_DIMENSIONS['16:9']!
  return { durationInFrames: totalFrames, fps: MEDIA_RENDER_FPS, width: dims.width, height: dims.height }
}

export function RemotionRoot() {
  return (
    <Composition
      id={MEDIA_COMPOSITION_ID}
      component={CourseExplainer}
      durationInFrames={300}
      fps={MEDIA_RENDER_FPS}
      width={1920}
      height={1080}
      defaultProps={sample as unknown as CourseExplainerProps}
      calculateMetadata={calculateMetadata}
    />
  )
}
