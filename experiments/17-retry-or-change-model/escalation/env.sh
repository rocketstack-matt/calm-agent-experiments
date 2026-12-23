export CANVAS_RUNS=$PWD/sandbox/canvas-escalation
export JAVA_HOME=${JAVA_HOME:-$PWD/sandbox/d18-builds/jdk}
export PATH="$JAVA_HOME/bin:$PATH" MAVEN_OPTS='-Xmx640m -XX:ActiveProcessorCount=2'
export CHROME=${CHROME:-$(ls -d "$HOME"/.agent-browser/browsers/chrome-*/chrome|sort -V|tail -1)}
export GOMAXPROCS=2 RAYON_NUM_THREADS=2 npm_config_offline=true
export lab=$(realpath "$(dirname "${BASH_SOURCE[0]}")")
