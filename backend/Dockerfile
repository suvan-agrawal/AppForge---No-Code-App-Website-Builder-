# syntax=docker/dockerfile:1
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q -DskipTests package

FROM eclipse-temurin:17-jre
RUN useradd --system --uid 1001 appforge
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER appforge
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
