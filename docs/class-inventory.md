# Class inventory

All class declarations under `backend/app` and `frontend/src`, grouped into a separate Markdown table for each source file. Fields list declared attributes and instance attributes assigned in methods (TypeScript also includes constructor parameter properties and accessors); methods list declarations in that class. Inherited members are not repeated. SQLAlchemy table metadata (`__tablename__`, `__table_args__`) on the entity classes is left out. Test helper classes under `frontend/src` are included.

## `backend/app/api/deps.py`

| Class | Fields | Methods |
|---|---|---|
| `AppContainer` | `database`, `email`, `hasher`, `images`, `login_throttle`, `pipeline`, `policies`, `registry`, `review_targets`, `settings`, `signup_throttle`, `tokens` | (none) |

## `backend/app/core/config.py`

| Class | Fields | Methods |
|---|---|---|
| `DatabaseSettings` | `database_url`, `model_config` | `_normalise_database_url()` |
| `Settings` | `access_token_minutes`, `allowed_image_types`, `app_base_url`, `app_name`, `conditions`, `cors_origins`, `email_outbox_dir`, `environment`, `frontend_host`, `jwt_algorithm`, `jwt_secret`, `login_max_failures`, `login_window_seconds`, `max_upload_bytes`, `models_dir`, `password_reset_minutes`, `refresh_token_days`, `review_target_routine_hours`, `review_target_urgent_hours`, `risk_policy_path`, `signup_max_per_window`, `signup_window_seconds`, `smtp_host`, `smtp_password`, `smtp_port`, `smtp_sender`, `smtp_starttls`, `smtp_username`, `time_zone`, `upload_dir` | `_known_time_zone()`, `_use_frontend_host()`, `_reject_placeholder()` |

## `backend/app/core/database.py`

| Class | Fields | Methods |
|---|---|---|
| `Base` | (none) | (none) |
| `UTCDateTime` | `cache_ok`, `impl` | `process_bind_param()`, `process_result_value()` |
| `Database` | `_session_factory`, `engine` | `__init__()`, `session()` |

## `backend/app/core/errors.py`

| Class | Fields | Methods |
|---|---|---|
| `AppError` | `code`, `details`, `message`, `status_code` | `__init__()` |
| `AuthenticationError` | `code`, `status_code` | (none) |
| `PermissionDeniedError` | `code`, `status_code` | (none) |
| `NotFoundError` | `code`, `status_code` | (none) |
| `ConflictError` | `code`, `status_code` | (none) |
| `UnprocessableImageError` | `code`, `status_code` | (none) |
| `ConsentRequiredError` | `code`, `status_code` | (none) |
| `PayloadTooLargeError` | `code`, `status_code` | (none) |

## `backend/app/core/security.py`

| Class | Fields | Methods |
|---|---|---|
| `PasswordHasher` | `_hasher` | `__init__()`, `hash()`, `verify()` |
| `TokenClaims` | `expires_at`, `jti`, `role`, `token_type`, `user_id` | (none) |
| `TokenService` | `ACCESS`, `REFRESH`, `_algorithm`, `_secret`, `_ttl` | `__init__()`, `issue()`, `decode()` |

## `backend/app/core/throttle.py`

| Class | Fields | Methods |
|---|---|---|
| `TooManyAttemptsError` | `code`, `status_code` | (none) |
| `LoginThrottle` | `_clock`, `_failures`, `_lock`, `_max`, `_message`, `_window` | `__init__()`, `key()`, `check()`, `record_failure()`, `reset()`, `_prune()` |

## `backend/app/ml/condition_model.py`

| Class | Fields | Methods |
|---|---|---|
| `ConditionModel` | `_card` | `__init__()`, `card()`, `condition()`, `version()`, `predict_proba()` |
| `TFLiteConditionModel` | `_input_index`, `_input_shape`, `_interpreter`, `_lock`, `_output_index` | `__init__()`, `runtime()`, `input_size()`, `predict_proba()` |

## `backend/app/ml/evaluation.py`

| Class | Fields | Methods |
|---|---|---|
| `Interval` | `estimate`, `high`, `low` | `__str__()` |

## `backend/app/ml/exceptions.py`

| Class | Fields | Methods |
|---|---|---|
| `ScreeningError` | (none) | (none) |
| `InvalidImageError` | (none) | (none) |
| `ImageQualityError` | `report` | `__init__()` |
| `ModelNotAvailableError` | (none) | (none) |
| `RecordValidationError` | (none) | (none) |
| `RecordNotFoundError` | (none) | (none) |
| `RemoteError` | (none) | (none) |
| `RemoteUnavailableError` | (none) | (none) |
| `RemoteAuthError` | (none) | (none) |
| `RemoteRejectedError` | (none) | (none) |

## `backend/app/ml/model_card.py`

| Class | Fields | Methods |
|---|---|---|
| `ModelCard` | `architecture`, `condition`, `display_name`, `file`, `input`, `labels`, `limitations`, `metrics`, `metrics_status`, `output`, `sha256`, `task`, `threshold`, `threshold_source`, `training`, `version` | `input_shape()`, `interpolation()`, `_check_interpolation()`, `load()` |

## `backend/app/ml/preprocessing.py`

| Class | Fields | Methods |
|---|---|---|
| `ImagePreprocessor` | `_resample`, `_target_size` | `__init__()`, `target_size()`, `load()`, `_to_rgb()`, `to_batch()`, `_resize_float()` |

## `backend/app/ml/quality.py`

| Class | Fields | Methods |
|---|---|---|
| `QualityReport` | `blocking_issues`, `brightness`, `contrast`, `sharpness`, `warnings` | `is_usable()` |
| `ImageQualityChecker` | `_brightness_bounds`, `_fundus`, `_min_contrast`, `_min_sharpness`, `_min_side` | `__init__()`, `assess()`, `_laplacian_variance()` |
| `FundusCheck` | `field_fraction`, `lit_level`, `max_corner_brightness`, `min_centre_gap`, `min_red_green_ratio` | `measure()`, `looks_like_fundus()` |

## `backend/app/ml/registry.py`

| Class | Fields | Methods |
|---|---|---|
| `ModelStatus` | `available`, `card`, `condition`, `reason` | (none) |
| `ModelRegistry` | `_conditions`, `_loader`, `_models`, `_statuses` | `__init__()`, `conditions()`, `discover()`, `_try_register()`, `_reject()`, `get()`, `status()`, `statuses()` |

## `backend/app/ml/risk_policy.py`

| Class | Fields | Methods |
|---|---|---|
| `RiskAssessment` | `positive`, `recommendation`, `refer_suggested`, `risk_level`, `severity_band`, `uncertain` | (none) |
| `RiskPolicy` | `recommendations`, `refer_when_positive`, `refer_when_uncertain`, `severity_bands`, `threshold`, `uncertainty_margin` | `__post_init__()`, `assess()`, `_band()` |
| `ScoredResult` | `condition`, `model_available`, `positive`, `refer_suggested`, `severity_band`, `uncertain` | (none) |
| `ReferralAdvisor` | `low_quality_advice`, `queue_automatically`, `urgent_from_band` | `queues_automatically()`, `default_priority()`, `queued_conditions()`, `advise()` |
| `RiskPolicyFactory` | `_config`, `_default`, `_overrides` | `__init__()`, `from_file()`, `advisor()`, `for_condition()` |

## `backend/app/ml/thresholding.py`

| Class | Fields | Methods |
|---|---|---|
| `OperatingPoint` | `accuracy`, `f1`, `fn`, `fp`, `precision`, `sensitivity`, `specificity`, `threshold`, `tn`, `tp` | (none) |

## `backend/app/models/entities.py`

| Class | Fields | Methods |
|---|---|---|
| `User` | `created_at`, `email`, `facility`, `full_name`, `id`, `is_active`, `password_hash`, `requested_role`, `role`, `specialties`, `status`, `status_reason` | (none) |
| `PasswordResetToken` | `created_at`, `expires_at`, `id`, `token_hash`, `used_at`, `user_id` | (none) |
| `RefreshToken` | `expires_at`, `jti`, `revoked_at`, `user_id` | (none) |
| `Patient` | `client_uuid`, `code`, `created_at`, `created_by_id`, `has_diabetes`, `id`, `screenings`, `sex`, `year_of_birth` | (none) |
| `Screening` | `captured_at`, `client_uuid`, `created_at`, `created_by`, `created_by_id`, `discard_reason`, `discarded_at`, `discarded_by_id`, `eye`, `id`, `image_path`, `image_sha256`, `new_decision`, `patient`, `patient_consent`, `patient_id`, `quality`, `referral`, `results`, `reviews`, `status`, `updated_at` | (none) |
| `DiagnosisResult` | `condition`, `id`, `model_available`, `model_version`, `positive`, `probability`, `recommendation`, `refer_suggested`, `risk_level`, `screening`, `screening_id`, `severity_band`, `threshold`, `uncertain` | (none) |
| `Referral` | `assigned_at`, `assigned_to`, `assigned_to_id`, `closed_at`, `conditions`, `created_at`, `id`, `is_open`, `priority`, `question`, `queued_automatically`, `reason`, `screening`, `screening_id` | (none) |
| `ReviewEvent` | `action`, `condition`, `created_at`, `id`, `note`, `override_positive`, `reviewer`, `reviewer_id`, `screening`, `screening_id` | (none) |
| `SyncLog` | `attempt`, `client_uuid`, `created_at`, `entity_type`, `error`, `id`, `outcome`, `user_id` | (none) |
| `AuditEvent` | `action`, `actor_id`, `created_at`, `entity_id`, `entity_type`, `id` | (none) |
| `AppendOnlyViolation` | (none) | (none) |

## `backend/app/models/enums.py`

| Class | Fields | Methods |
|---|---|---|
| `Role` | `ADMIN`, `HEALTH_WORKER`, `SPECIALIST` | (none) |
| `AccountStatus` | `APPROVED`, `PENDING`, `REJECTED` | (none) |
| `Eye` | `LEFT`, `RIGHT` | (none) |
| `Sex` | `FEMALE`, `MALE`, `OTHER`, `UNKNOWN` | (none) |
| `RiskLevel` | `HIGH`, `LOW`, `MEDIUM` | (none) |
| `ScreeningStatus` | `COMPLETED`, `REFERRED`, `RETAKE_REQUESTED`, `REVIEWED` | (none) |
| `ReviewAction` | `APPROVE`, `COMMENT`, `OVERRIDE`, `REQUEST_RETAKE` | (none) |
| `Specialty` | `CATARACT`, `DR`, `GENERAL`, `GLAUCOMA` | (none) |
| `ReviewPriority` | `ROUTINE`, `URGENT` | (none) |
| `ReferralReason` | `MANUAL`, `POSITIVE`, `UNCERTAIN` | (none) |
| `SyncOutcome` | `ACCEPTED`, `DUPLICATE`, `REJECTED` | (none) |
| `ReferralAdvice` | `CONSIDER`, `NONE`, `RECOMMENDED` | (none) |

## `backend/app/repositories/__init__.py`

| Class | Fields | Methods |
|---|---|---|
| `Repository` | `model`, `session` | `__init__()`, `get()`, `add()` |
| `UserRepository` | `model` | `by_email()`, `list()`, `active_admins()`, `count_by_role()`, `count_pending()` |
| `RefreshTokenRepository` | `model` | `revoke_all_for()` |
| `PasswordResetRepository` | `model` | `by_hash()` |
| `PatientRepository` | `model` | `by_code()`, `by_client_uuid()`, `search()`, `has_referred_screening()` |
| `ScreeningRepository` | `model` | `get_full()`, `by_client_uuid()`, `list()`, `review_queue()`, `with_new_decision()`, `created_times()`, `changed_since()` |
| `ReviewRepository` | `model` | `for_screening()` |
| `SyncLogRepository` | `model` | (none) |
| `AuditRepository` | `model` | `list()` |
| `AnalyticsRepository` | `session` | `__init__()`, `total_screenings()`, `positives_per_condition()`, `referral_count()`, `open_referral_count()`, `open_referrals()`, `first_review_delays()`, `model_versions_in_use()`, `status_counts()` |

## `backend/app/schemas/__init__.py`

| Class | Fields | Methods |
|---|---|---|
| `ORMModel` | `model_config` | (none) |
| `RegisterRequest` | `email`, `full_name`, `model_config`, `password`, `requested_role` | (none) |
| `ForgotPasswordRequest` | `email` | (none) |
| `ResetPasswordRequest` | `model_config`, `password`, `token` | (none) |
| `LoginRequest` | `email`, `password` | (none) |
| `RefreshRequest` | `refresh_token` | (none) |
| `TokenPair` | `access_token`, `expires_in`, `refresh_token`, `token_type` | (none) |
| `UserOut` | `created_at`, `email`, `facility`, `full_name`, `id`, `is_active`, `requested_role`, `role`, `specialties`, `status`, `status_reason` | `_none_is_empty()` |
| `UserUpdate` | `facility`, `is_active`, `model_config`, `role`, `specialties`, `status`, `status_reason` | `_reason_for_rejection()` |
| `AdminUserCreate` | `email`, `facility`, `full_name`, `model_config`, `password`, `role`, `specialties` | (none) |
| `PatientCreate` | `client_uuid`, `code`, `has_diabetes`, `model_config`, `sex`, `year_of_birth` | `_valid_generated_code()` |
| `PatientOut` | `code`, `created_at`, `has_diabetes`, `id`, `last_screened_at`, `screening_count`, `sex`, `year_of_birth` | (none) |
| `ConditionResultOut` | `condition`, `display_name`, `model_available`, `model_version`, `positive`, `probability`, `recommendation`, `refer_suggested`, `risk_level`, `severity_band`, `threshold`, `uncertain` | (none) |
| `QualityOut` | `brightness`, `contrast`, `sharpness`, `usable`, `warnings` | (none) |
| `ReviewEventOut` | `action`, `condition`, `created_at`, `id`, `note`, `override_positive`, `reviewer_name` | (none) |
| `ScreeningOut` | `assigned_to_id`, `assigned_to_name`, `captured_at`, `client_uuid`, `created_at`, `created_by_name`, `disclaimer`, `eye`, `id`, `new_decision`, `patient_code`, `patient_consent`, `patient_id`, `quality`, `queued_automatically`, `referral_advice`, `referral_conditions`, `referral_question`, `referral_reason`, `referred_at`, `results`, `review_due_at`, `review_overdue`, `review_priority`, `reviews`, `status`, `suggested_priority`, `updated_at` | (none) |
| `ScreeningCreated` | `duplicate` | (none) |
| `AskSpecialistRequest` | `conditions`, `model_config`, `priority`, `question` | (none) |
| `DiscardRequest` | `model_config`, `reason` | (none) |
| `NewDecisionsOut` | `count`, `screening_ids` | (none) |
| `DailyCountsOut` | `days`, `time_zone`, `today` | (none) |
| `ReviewRequest` | `action`, `condition`, `model_config`, `note`, `override_positive` | `_check_action_fields()` |
| `QueueItemOut` | `assigned_to_me`, `assigned_to_name`, `conditions`, `created_at`, `created_by_facility`, `created_by_name`, `due_at`, `eye`, `flagged_conditions`, `highest_band`, `matches_my_specialties`, `overdue`, `patient_code`, `priority`, `question`, `referral_reason`, `screening_id`, `waiting_since` | (none) |
| `SyncPushRequest` | `patients` | (none) |
| `SyncItemResult` | `client_uuid`, `code`, `error`, `outcome`, `server_id` | (none) |
| `SyncPushResponse` | `results` | (none) |
| `SyncDecision` | `client_uuid`, `latest_action`, `latest_note`, `screening_id`, `status`, `updated_at` | (none) |
| `SyncPullResponse` | `decisions`, `server_time` | (none) |
| `ModelInfoOut` | `architecture`, `available`, `condition`, `display_name`, `input`, `labels`, `limitations`, `metrics`, `metrics_status`, `status_reason`, `threshold`, `threshold_source`, `training`, `uncertainty_margin`, `version` | (none) |
| `DailyCount` | `count`, `day` | (none) |
| `AnalyticsOut` | `median_review_turnaround_hours`, `model_versions_in_use`, `open_referrals`, `overdue_by_priority`, `overdue_referrals`, `pending_requests`, `positives_per_condition`, `referral_rate`, `review_targets_hours`, `screenings_per_day`, `time_zone`, `total_screenings`, `users_by_role` | (none) |

## `backend/app/services/access.py`

| Class | Fields | Methods |
|---|---|---|
| `AccessPolicy` | `_patients` | `__init__()`, `check_patient()`, `check_screening()`, `require_role()` |

## `backend/app/services/analytics.py`

| Class | Fields | Methods |
|---|---|---|
| `AnalyticsService` | `_analytics`, `_screenings`, `_targets`, `_users`, `_zone` | `__init__()`, `summary()` |

## `backend/app/services/audit.py`

| Class | Fields | Methods |
|---|---|---|
| `AuditService` | `_audit` | `__init__()`, `record()` |

## `backend/app/services/auth.py`

| Class | Fields | Methods |
|---|---|---|
| `PasswordResetConfig` | `app_base_url`, `sender`, `valid_minutes` | (none) |
| `AuthService` | `_access_ttl_seconds`, `_audit`, `_hasher`, `_refresh_tokens`, `_reset_config`, `_resets`, `_session`, `_signup_throttle`, `_throttle`, `_tokens`, `_users` | `__init__()`, `register()`, `_notify_admins_of_sign_up()`, `login()`, `refresh()`, `logout()`, `user_from_access_token()`, `request_password_reset()`, `reset_password()`, `_may_sign_in()`, `_issue_pair()` |

## `backend/app/services/email.py`

| Class | Fields | Methods |
|---|---|---|
| `EmailSender` | (none) | `send()` |
| `OutboxEmailSender` | `_directory`, `_echo` | `__init__()`, `send()` |
| `SmtpEmailSender` | `_host`, `_password`, `_port`, `_sender`, `_starttls`, `_timeout`, `_username` | `__init__()`, `send()` |

## `backend/app/services/image_store.py`

| Class | Fields | Methods |
|---|---|---|
| `ImageStore` | `_root` | `__init__()`, `save()`, `delete()`, `path_for()` |

## `backend/app/services/patients.py`

| Class | Fields | Methods |
|---|---|---|
| `PatientService` | `_access`, `_audit`, `_patients`, `_session` | `__init__()`, `register()`, `_unique_code()`, `search()`, `get()` |

## `backend/app/services/pipeline.py`

| Class | Fields | Methods |
|---|---|---|
| `ConditionOutcome` | `assessment`, `condition`, `display_name`, `model_available`, `model_version`, `probability`, `threshold` | `recommendation()` |
| `PipelineOutcome` | `conditions`, `image_format`, `image_sha256`, `quality` | (none) |
| `ScreeningPipeline` | `_allowed_types`, `_max_upload_bytes`, `_policies`, `_preprocessors`, `_quality_checker`, `_registry` | `__init__()`, `validate_upload()`, `run()`, `_score()` |

## `backend/app/services/presenters.py`

| Class | Fields | Methods |
|---|---|---|
| `ScreeningPresenter` | `_advisor`, `_targets` | `__init__()`, `screening()` |

## `backend/app/services/review_targets.py`

| Class | Fields | Methods |
|---|---|---|
| `ReviewTargets` | `routine_hours`, `urgent_hours` | `__post_init__()`, `due_at()`, `is_overdue()` |

## `backend/app/services/reviews.py`

| Class | Fields | Methods |
|---|---|---|
| `ReviewService` | `_audit`, `_reviews`, `_screenings`, `_session`, `_targets` | `__init__()`, `queue()`, `matches()`, `take()`, `_open_case()`, `_queue_item()`, `review()`, `history()` |

## `backend/app/services/screenings.py`

| Class | Fields | Methods |
|---|---|---|
| `ScreeningService` | `_access`, `_advisor`, `_audit`, `_images`, `_patients`, `_pipeline`, `_screenings`, `_session`, `_zone` | `__init__()`, `time_zone()`, `create()`, `_existing()`, `_validate_captured_at()`, `_build()`, `ask_specialist()`, `discard()`, `daily_counts()`, `get()`, `open()`, `new_decisions()`, `list_mine()`, `image_path()` |

## `backend/app/services/sync.py`

| Class | Fields | Methods |
|---|---|---|
| `SyncService` | `_patients`, `_screenings`, `_session` | `__init__()`, `push()`, `pull()` |

## `backend/app/services/users.py`

| Class | Fields | Methods |
|---|---|---|
| `UserService` | `_app_base_url`, `_audit`, `_email`, `_hasher`, `_session`, `_users` | `__init__()`, `list()`, `create()`, `update()`, `_notify_decision()` |

## `frontend/src/lib/api/http.ts`

| Class | Fields | Methods |
|---|---|---|
| `ApiError` | `code`, `details`, `status` | `constructor()` |
| `NetworkError` | (none) | `constructor()` |
| `HttpClient` | `baseUrl`, `onSessionExpired`, `refreshing`, `tokens` | `constructor()`, `request()`, `send()`, `url()`, `refreshOnce()`, `refresh()`, `parse()` |

## `frontend/src/lib/auth/tokenStore.ts`

| Class | Fields | Methods |
|---|---|---|
| `TokenStore` | `accessToken`, `refreshToken`, `storage`, `tokens` | `constructor()`, `save()`, `clear()`, `read()` |

## `frontend/src/offline/repository.ts`

| Class | Fields | Methods |
|---|---|---|
| `IndexedDbQueueRepository` | `db` | `constructor()`, `all()`, `get()`, `put()`, `remove()`, `getMeta()`, `setMeta()` |
| `InMemoryQueueRepository` | `items`, `meta` | `all()`, `get()`, `put()`, `remove()`, `getMeta()`, `setMeta()` |

## `frontend/src/offline/syncQueue.test.ts`

| Class | Fields | Methods |
|---|---|---|
| `FakeServer` | `api`, `calls`, `mode`, `patients`, `pulls`, `screenings` | (none) |

## `frontend/src/offline/syncQueue.ts`

| Class | Fields | Methods |
|---|---|---|
| `SyncQueue` | `api`, `backoff`, `newUuid`, `now`, `repo`, `running` | `constructor()`, `enqueuePatient()`, `enqueueScreening()`, `list()`, `retry()`, `discard()`, `syncNow()`, `cycle()`, `isDue()`, `push()`, `pushPatient()`, `pushScreening()`, `recordFailure()`, `pullDecisions()`, `base()` |
