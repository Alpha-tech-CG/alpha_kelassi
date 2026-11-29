import { Config } from '@remotion/cli/config'

// Rendu local (aperçu, tests). Le rendu de production se fait sur Remotion Lambda.
Config.setVideoImageFormat('jpeg')
Config.setOverwriteOutput(true)
