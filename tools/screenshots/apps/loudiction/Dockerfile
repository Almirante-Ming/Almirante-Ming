# Build the Web (Wasm) bundle and the Spring server jar, then run it on 8765.
FROM eclipse-temurin:25-jdk AS build
# The Node.js that Gradle downloads for the Wasm build needs libatomic1, absent from this image.
RUN apt-get update && apt-get install -y --no-install-recommends libatomic1 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY . .
# Production web bundle (the one the E2E tests use); tests are not needed for screenshots.
RUN ./gradlew --no-daemon -q :server:bootJar -x test -Ploudiction.webDist=production \
 && cp "$(ls server/build/libs/*.jar | grep -v plain | head -1)" /server.jar

FROM eclipse-temurin:25-jre
COPY --from=build /server.jar /server.jar
EXPOSE 8765
CMD ["java", "-jar", "/server.jar"]
