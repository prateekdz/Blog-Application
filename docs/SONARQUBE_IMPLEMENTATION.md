# SonarQube Implementation

`sonar.frontend.properties` and `sonar.backend.properties` define each component's sources and coverage report locations. The Jenkins pipeline analyzes both and waits for the configured Quality Gate before Docker build/deployment stages.

The SonarQube server URL, token, project, and dashboard evidence must be configured externally.
