# SonarQube Implementation

`sonar-project.properties` defines the frontend and backend sources and backend coverage report location. The Jenkins pipeline analyzes both and waits for the configured Quality Gate before Docker build/deployment stages.

The SonarQube server URL, token, project, and dashboard evidence must be configured externally.
