# recorded-152-workspace — the frozen workspace of feature 152 (FX-155-REPLAY152)

A **read-only** copy of the control-plane workspace `~/.specstride/workspaces/94f747a310013d36`
(feature `152-commit-backpressure`), made on 2026-12-08 for spec 155 (T020;
F155-SC-001). Nothing here is written by a test: the tests of
spec 155 read these files, or copy them into a temporary control root first.

## What was copied

| Part | Source (under the workspace) | Files |
|---|---|---|
| every run file with its snapshot | `runs/<runId>/events.jsonl`, `runs/<runId>/snapshot.json` | 55 (55 run directories) |
| the feature links | `features/*/runs/<runId>/**` (every file) | 0 |
| the rejection notices | `features/152-commit-backpressure/feedback/*.md`, `features/152-commit-backpressure/set-aside/phase<N>/phase<N>.<k>.md` | 49 |
| the verification records | `features/152-commit-backpressure/verification/**` | 0 |
| the ledger and loop records | `features/152-commit-backpressure/ledger.json`, `features/152-commit-backpressure/loop.json` | 2 |
| the commit-gate block records | `commit-gate/**/*.block.json` | 5 |
| the feature's task list | `specs/152-commit-backpressure/tasks.md` of this repository (the workspace holds none) → `features/152-commit-backpressure/tasks.md` | 1 |

Left out on purpose: the parallel plans and worker outputs of a run (`parallel-plan.json`,
`parallel-ledger.jsonl`, `workers/`, `worker-outputs/`), the diagnostician and accelerator
records under `set-aside/phase<N>/recovery/` (a hint there quotes a private-key header the
commit gate refuses), and every other record of the workspace (tree store, keys, indexes).

## Attribution

The workspace holds feature 152 alone (`features/` has one directory), so every run file is
attributed by today's rule (RA-1: the only feature). The feature keeps no `features/*/runs/`
link and no `verification/` directory, and its `feedback/` directory is empty: its rejection
notices are all under `set-aside/`. No run directory of this workspace is named
unattributable by the record.

The record this copy reproduces (rows T1, M1 of the grounding ledger): 121 attempt records
over 73 unique attempts; 24 gate deaths, 20 critic rejections, 0 MALFORMED, 5 commit-blocked,
7 approved.

## Digest table

One line per copied file, `<path> <bytes> <sha256>`, the path relative to this directory, sorted.
112 files, 390969 bytes. `recorded-workspaces.test.ts` (T021) checks every line against the files,
and that no file of this directory other than this README is missing from the table.

```digest
commit-gate/phase1.10.block.json 1075 d8f7b9122b168a660423b82c0c1b4c8bfc59d0c1b7de1a7bfe4c4b89990f85e7
commit-gate/phase2.8.block.json 669 a29f9b78cabcf425333c0c2b14204b47d6b993c7d5911d39a210d6f3e59617ab
commit-gate/phase3.11.block.json 657 845bf8c6d6843ab163d2b700017f24fafcc2e81ac6b2d941f46d700345c9b7d8
commit-gate/phase3.12.block.json 657 f9dd16fd0f9c0aab1702bd3015a5a2a693ed28782d1e71fd39fb3d234a63c28d
commit-gate/phase6.3.block.json 1050 42820701b30c801d283329b9ace7a0e1886719a729c23e0f45d073842514b785
features/152-commit-backpressure/ledger.json 898 3564a1c24975853009168e1f0bb56cf2c164d0546471f70091dc723701adc262
features/152-commit-backpressure/loop.json 714 3937596a45cdd4fd2f5f73ce71a80c05d51abc36f6ff5cb7a0854fd1276b4a68
features/152-commit-backpressure/set-aside/phase1/phase1.1.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.10.md 1499 c904f9650c6d46c3d6c500abfce9ce84168e4e559a7fa0cebdcff400d1588fd9
features/152-commit-backpressure/set-aside/phase1/phase1.11.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.2.md 613 8781b61400fbd034b38af5f1cf1974bccad2299fb3d67df55d51016592e6adda
features/152-commit-backpressure/set-aside/phase1/phase1.3.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.4.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.5.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.6.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.7.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.8.md 212 35da5b43b83ef0b3c66e28049c56e396d9075d05d4ad0c3621a2f9459883a74e
features/152-commit-backpressure/set-aside/phase1/phase1.9.md 1955 43289bf8dadc5d514455a138df8ed73a24ed1624d30d6639b45358568045a15e
features/152-commit-backpressure/set-aside/phase2/phase2.1.md 1233 7625561ebbebe726de0a64b2d82bd5aa6e6b7f696d4d5edbacef1e469729c6fc
features/152-commit-backpressure/set-aside/phase2/phase2.10.md 212 d6dc370db7e5fd18c89348ebe8b8a1a7c9b7e541feee8116ac4b32e3e07a215f
features/152-commit-backpressure/set-aside/phase2/phase2.2.md 3331 787030a1c713bf8d32c5a72a26bc3a5276197df19e9477924df711f038d6d9ea
features/152-commit-backpressure/set-aside/phase2/phase2.3.md 3144 b3c536f3a2f9600b5a858e42f73351a01cddd5b7134f1616bebe059a1a328438
features/152-commit-backpressure/set-aside/phase2/phase2.4.md 1845 da59025bf867ac207591424065beaba3a9bfe85a21e017f3a7b0d3d25dae9654
features/152-commit-backpressure/set-aside/phase2/phase2.5.md 212 d6dc370db7e5fd18c89348ebe8b8a1a7c9b7e541feee8116ac4b32e3e07a215f
features/152-commit-backpressure/set-aside/phase2/phase2.6.md 3116 f19a81dd47e4dbb526b19208c139972a7ecfa9c8f0a0125395caa26564a0826d
features/152-commit-backpressure/set-aside/phase2/phase2.7.md 2719 5fb22ec6a4fb331acb5ab60dffbf3db45ab809c8206a1fa58a083733d901053c
features/152-commit-backpressure/set-aside/phase2/phase2.8.md 961 99e90edabd0c11418a595c4ecaa1ce85f4f87b6076f8e3400e55aa9a9fb0a6b5
features/152-commit-backpressure/set-aside/phase2/phase2.9.md 212 d6dc370db7e5fd18c89348ebe8b8a1a7c9b7e541feee8116ac4b32e3e07a215f
features/152-commit-backpressure/set-aside/phase3/phase3.1.md 212 ce84439a149e14a4ad7fd34ab70444e3cac0f9f23052a8c90364790a6f68b69d
features/152-commit-backpressure/set-aside/phase3/phase3.10.md 1342 837183eaa06270e97ea437e04556fffa3296184cf23c3b049c7971f1e62c29d2
features/152-commit-backpressure/set-aside/phase3/phase3.11.md 949 0cb28647514f1fa966a23179d3a3752032e8fdf3352b36c460cf8315d5919cae
features/152-commit-backpressure/set-aside/phase3/phase3.12.md 949 287ec19e64b65db841e877a1d36a733f1f40f48c5c0a93fbeee44ef854b0043e
features/152-commit-backpressure/set-aside/phase3/phase3.2.md 2019 12ccb5620e8a7326dccdcc59c8b86576f75524c7338d28bc57e9c5605088cc2f
features/152-commit-backpressure/set-aside/phase3/phase3.3.md 975 901a7acf167343606168663ba9244df7013785d3d83846a4032769ed07aeb8a4
features/152-commit-backpressure/set-aside/phase3/phase3.4.md 212 ce84439a149e14a4ad7fd34ab70444e3cac0f9f23052a8c90364790a6f68b69d
features/152-commit-backpressure/set-aside/phase3/phase3.5.md 806 84820e7bb5ba64f64f96abdd068a237fda1ef64b9fc8fc23143637103a09be5f
features/152-commit-backpressure/set-aside/phase3/phase3.6.md 212 ce84439a149e14a4ad7fd34ab70444e3cac0f9f23052a8c90364790a6f68b69d
features/152-commit-backpressure/set-aside/phase3/phase3.7.md 212 ce84439a149e14a4ad7fd34ab70444e3cac0f9f23052a8c90364790a6f68b69d
features/152-commit-backpressure/set-aside/phase3/phase3.8.md 212 ce84439a149e14a4ad7fd34ab70444e3cac0f9f23052a8c90364790a6f68b69d
features/152-commit-backpressure/set-aside/phase3/phase3.9.md 212 ce84439a149e14a4ad7fd34ab70444e3cac0f9f23052a8c90364790a6f68b69d
features/152-commit-backpressure/set-aside/phase4/phase4.1.md 964 8b035f2dc154a11f739d5e3c520d96400ae16b4fe344b9a459935a9e28da6115
features/152-commit-backpressure/set-aside/phase4/phase4.2.md 980 cb7c347d0fc141364793bdec2a277587dedd2c9632e6f9fd177b5a85bea08d2d
features/152-commit-backpressure/set-aside/phase4/phase4.3.md 617 cc85e551ea8980a840fb36d926204d40846dc2db6e73ca229bbd657621a02b3a
features/152-commit-backpressure/set-aside/phase4/phase4.4.md 212 27ed93ba1ac00ca36eb439b013ec40fb86744a73ce70aad87394dab7e0d20f2e
features/152-commit-backpressure/set-aside/phase4/phase4.5.md 464 85f02b9c4f3caaa6c458d0594e8a3230653281030f599699872c02b355c07569
features/152-commit-backpressure/set-aside/phase4/phase4.6.md 212 27ed93ba1ac00ca36eb439b013ec40fb86744a73ce70aad87394dab7e0d20f2e
features/152-commit-backpressure/set-aside/phase4/phase4.7.md 212 27ed93ba1ac00ca36eb439b013ec40fb86744a73ce70aad87394dab7e0d20f2e
features/152-commit-backpressure/set-aside/phase5/phase5.1.md 1742 e8f01d46aa238feb3c369bac7e0bda12480f72ee0d892cbbdc72db21cce48d1d
features/152-commit-backpressure/set-aside/phase5/phase5.2.md 478 e710c62476feea102905fb7d9236d6378e346f37c5fe65c2f4e968c7538e90cc
features/152-commit-backpressure/set-aside/phase6/phase6.1.md 212 ff8bc064aea32877874bc13177ef365d3a5d0bf1cf3a70b876cc83851ad57559
features/152-commit-backpressure/set-aside/phase6/phase6.2.md 484 81b0d75d57c283836b04fedd8c603664697ed68f8ea16368ab69299bcd978300
features/152-commit-backpressure/set-aside/phase6/phase6.3.md 1490 50a3a6c5c753dafd183bf80274c53c25508ec3bd394ee2898e02f57e7497aa0a
features/152-commit-backpressure/set-aside/phase7/phase7.18.md 212 44a8c59f542f63ea9c3c4a585ea26b8dc6700e9974e49260f62f19a909576405
features/152-commit-backpressure/set-aside/phase7/phase7.19.md 212 44a8c59f542f63ea9c3c4a585ea26b8dc6700e9974e49260f62f19a909576405
features/152-commit-backpressure/set-aside/phase7/phase7.20.md 212 44a8c59f542f63ea9c3c4a585ea26b8dc6700e9974e49260f62f19a909576405
features/152-commit-backpressure/set-aside/phase7/phase7.21.md 865 dfb826fc4c488a6eb107e62b15e0438c5ee136be168f99d1b07c87239aa17252
features/152-commit-backpressure/tasks.md 62906 f03b0cf1b9776ebe388e92b51d8ffaca31db7b84af578a860373f151e9853a21
runs/run-00530fbc-92a8-4340-811a-ff52c2340a5b/events.jsonl 1015 1990971b3ede6f7fb3d7b8a5d60defc63a2c4d8c8ef396f4a6ce8cdd0c397ed5
runs/run-07798a84-520e-4f92-ba61-6e1b97974bb4/events.jsonl 1499 7e91bb1f7eb6037c3263ccda0223f67e26ee151178e23935c4be68ff33d39076
runs/run-0a94ff74-b115-40be-9c88-cea7e6d34107/events.jsonl 19636 ee3589e32645d727b48a2122daed7eb21263ca817c0def66419f2ef53a17abf1
runs/run-13ef47f1-8c56-4c0f-a09a-554a1cf8c2ae/events.jsonl 1059 1a3f7b25a7fc47082b7ead5c5b5aaf63df5aeb8a571f25b1376dbacbd4f2add2
runs/run-19e5c155-8937-4fc5-9c7c-8fdbccbdcba8/events.jsonl 1372 23eb7fcecc38d634b178864d2fbb1bd80baee8a4825c1f897088052f5b33ac15
runs/run-1d184cbc-13f7-4ba8-bd7f-0b04e4f35310/events.jsonl 1111 f04cecee3f8c09f40578830912a6dc4c88a44ed2f145de492608dfeaf8cc0cdf
runs/run-2862f7f9-38b5-404d-853b-05cb195928fb/events.jsonl 1211 a596623b5d421050f9aace0672a4a29c08602ee45ae45f6b6228506a283a43c5
runs/run-2d82f195-b6fd-4558-82bd-29908661ae8d/events.jsonl 14524 d9cf7b15d7b42a86a662751a1829136dcf0464450a71ad9273e197a317df6ea2
runs/run-3001b689-e47b-4a11-a51b-47de8546c60d/events.jsonl 1415 f151f624641954fba975a29f09b3c386dcb29a6afba8f6f3ae84c675e1cfd7ef
runs/run-32643d74-631e-4223-9d59-680300dba108/events.jsonl 1415 5d388b4c5bb25bdd6d2c49efb385091e5b66c6e77651580d608392a47bc2c1ac
runs/run-32b6b330-45e4-43d5-90f5-0d72b6e2f678/events.jsonl 27349 58ee9c473d4367c80b1b23705c6631d26c8e2a8f1474251a0ecf967d512d5ead
runs/run-335adca6-9f81-491f-81f5-9ee4970ed92d/events.jsonl 1059 a3aa3f5f7ab3bf2fba9bb1e66db4d4bec10d5b61f8ec9eea48a08afe29054883
runs/run-35aca555-337d-4120-aa1c-f6b344378d91/events.jsonl 58805 68fbfd83382917f46748592035806f8b27c8a18c68d5162996d65e9df4015752
runs/run-397cc827-d51c-4a9e-9017-82df62ea0f63/events.jsonl 1365 d5c4b2e60646f8ec2f99742303b32e60e959f9e8a549ea52d400cf65172f1f86
runs/run-4413e475-bfc3-45dc-ba12-5d039130dbb7/events.jsonl 1791 da988cac7e9d1937de9f3ea2021695cc561711e96e184ab253f5541c4785de79
runs/run-451a3416-2769-4341-8fac-0d57b1ea9f9b/events.jsonl 1785 7e1f7899f0bffa11480e12f43e28b1ffc36036ebd5d0faec3faee8e6653227e7
runs/run-4b92ee7a-1624-42b5-a321-04612749e04d/events.jsonl 1451 927f141316a13814255759d5a7066c502b4a846e6e4773c2defd6c692797522e
runs/run-6001e35d-6a8c-45fd-8c0a-0eb128cdff5e/events.jsonl 1211 8d1302ff87b33bfb517ea49e1283b86f0af8f90bb68acc72acfe0acf2f8a3b8e
runs/run-6d5a26f2-a983-4010-ac1a-a6346e3026af/events.jsonl 1340 3f049866cd0543d51d34a75e8830c04671a6582431dee6bf4081a1dd8332fa2e
runs/run-6d8cc1c0-bd29-4fbf-bd4d-fea4ec91e3d7/events.jsonl 1519 a4aae67ea7d01bde5cbeee5eee9d8827d404fbf7afec073a364ea080e875c4fd
runs/run-6ecdf452-4146-470f-9331-9cec51157c0d/events.jsonl 5233 562664dae893a551f419fad49a7a9f22500230f4a0ba1d82fede94c876bacaec
runs/run-72bfe749-a580-4923-9171-2cbfeb6b94b6/events.jsonl 1211 c38203b3e159b2e2a74d3e1d365dfbef61ad52feb0c9b49fb349fa600e4d32c1
runs/run-80b7fed2-1ccf-4835-9448-f3494a1d5bd1/events.jsonl 3309 c793ce189bac552a31a24dbaa50d4b247ea139788d2c511f19504dd1b2df7fe5
runs/run-88f73b2e-a323-4b3d-96bc-590a90ccc4b4/events.jsonl 6573 77b92cc276808ac7b4917fc007ca3afdce916caaa5b5b5d182a468de5475e413
runs/run-8b1cff1a-d8bf-4114-a3cd-92d4cd367038/events.jsonl 8735 62aa12f22e18c08088e25dbf3c322180da02ffdcfaaf310a4417aa69010a34df
runs/run-8b352aab-f123-4df2-97bf-efec8c697820/events.jsonl 1581 8febe45c65fd4aaf19cd221062d1af08b9a489093c4074492238ded7e311b47d
runs/run-8c9013c0-56a9-42c1-af56-c1306446fb6d/events.jsonl 1273 4fd985c648b4c12f9b99eecc241f179d303791e0a790bc88a2e3df9a31367de3
runs/run-8ed3de25-557c-4f53-a39d-f1b1ccdaff7b/events.jsonl 1157 f0594a1b90375abcefd934b8ccff8911944c0abd779e733f06f89d897810545b
runs/run-911813ca-97bd-49aa-9898-cdeae0474f03/events.jsonl 590 4800f8be9280e165e801bab1effb3fd124a53e7b9eaaa510f8cd02c1c4f35364
runs/run-9209924f-bc20-44ea-a080-5bceffa71013/events.jsonl 1059 f0bda16e81717f61fe7fa007bab488503669e77121542fa079ff51631ea5eefa
runs/run-96fdd96d-afce-465b-9587-3dd036fe675f/events.jsonl 1211 64d436a84c549126e33b4dbfd4cae432139e8c542617dcaf400c8d8544150151
runs/run-9876a984-739b-4084-805a-787424e37cd0/events.jsonl 1211 f4f2646d27628ccb42894bac8328832a84d52892800bde1322e63caebe3b83e4
runs/run-9912b12e-6c4e-4c9c-ba82-90f037e9ccc8/events.jsonl 590 59eab45dd5555062879103672852ba341350b884a5f74494a95541f2ac7ea741
runs/run-9e9e65a1-0c7f-44f1-bed9-3f5b15463a44/events.jsonl 1111 de0a81d0de0b5e611f5bebce7d1cb91f76c97292531134b93e681a797cda14bc
runs/run-a546fa9f-9329-4d17-b3aa-4067a0415335/events.jsonl 63024 1753a4a20bea6b47ef96ca83cb0a0d5165ae036d66297cefe865db6b88f72e58
runs/run-a6f870c4-546e-49e1-b074-98aac4600d2a/events.jsonl 1098 36018bca618c81be4721a834e6f2679bf7e23df87e7e89b6516fded785f4091a
runs/run-ade8c58d-c3d9-494e-a706-c6ca67dcf386/events.jsonl 1362 48ccaeb5e9fa31cd0b46a30d51213e40a7e2818921f6bde773a9d3c7a59bf4d2
runs/run-b51336e3-b1e3-4016-a924-0162e9ba1340/events.jsonl 6511 d5e512edebf20da0a413dd6718964f5fab5d3d24fb2a903d6e60d7b4b75ec810
runs/run-b5c78abc-4889-43b6-816a-1f97863ce149/events.jsonl 1240 849bee48c9896eaa7f094db89da75364afb0f85867f711d9722d420521791042
runs/run-b65ea275-e4ad-4421-838f-eba8ba222b1e/events.jsonl 1211 f327fc6fc78d1e5dae7048260cc2da7395eb5e149791a200b0959555f5487c35
runs/run-b827cd11-ed9b-44cc-b180-297b0fc11fdf/events.jsonl 1211 941842351fbc3f190c5e49083f292937db3f6251afb946a32fb10b189b30f700
runs/run-b9fe6ddd-977d-426d-90a2-4d42faf8d7bf/events.jsonl 2829 686f320b044accbc546f4854cfb96a83500868369d7757583b3fb5e09eb5c050
runs/run-cbfb594b-3b49-4d08-8a07-c22bbe2c570e/events.jsonl 4359 a68faf4722fbec207b9212f9a85163ba54c3535ff8e82bffd7c3359b4cfd296b
runs/run-d067470a-fc27-4af3-a7e3-d44115b987bf/events.jsonl 3673 977d6c2cf7d11ab1ffa721c1cd970109eb0120534dfaf6d5063c4f21239cdffb
runs/run-d7493d17-ddc5-4b75-b74d-13b77d9b04c5/events.jsonl 1111 b1f0373d83cf6d4050ebca88684f5a9e9121619c35b469d6aa642ffbe441eb37
runs/run-dc102023-9260-4fd0-8f3a-c9bb032f0e72/events.jsonl 1157 689ef43b437ae93f0cdcae6d430b8781ab16351375429b77bb37cad100d0d345
runs/run-e6947a86-8ee5-4c46-abb3-4e717d4301d6/events.jsonl 1684 785fb11a1b9df4f3349af6388c496fb54397597efe09bfaecb4479939d53ae43
runs/run-ea367726-8d90-4f4f-9211-04c91f37aac8/events.jsonl 5245 ad284676c38760e3de6a380fb8c69ecb154400e171ac50273935d735a2c605ab
runs/run-ebb07682-3bf5-4310-b7fc-f298c07f3695/events.jsonl 590 195f0529c788200f5f0f61a016e58a828781e829e0307b231fdafb7fdf29c1de
runs/run-ebb50850-0c8d-4821-85cc-cc8f15366b37/events.jsonl 2438 27901723df39d92dab4addcd958a60acfb77d31487989a6cddd7522f949ec95f
runs/run-ec626680-abf9-4631-aba5-3cd46bbc7d71/events.jsonl 1415 a61bb39a2961e5f6f9477adf623aeff5079dce21d512c23ab2cc07af809b835b
runs/run-ee5848b0-999a-46bb-8db6-8aef50a7d522/events.jsonl 1300 8edcb911a122cc0eafd45750a19505962d18bde117bfdf5d6ece3a43f0c94e78
runs/run-f1f74019-0308-4667-aba8-9372e6dadc34/events.jsonl 1159 05fde53a66c341afe616230e5e432eaea1f62089d7c07ef35e8f8892e7717faa
runs/run-f4d81ccc-7803-4f93-9030-a6dbfa560b26/events.jsonl 1211 cfd66983cc5cc0cf71ee640fc21efb78c1d311f4ecc110a3597b4f9dee0dbdda
runs/run-fba9b489-25de-459f-9224-1fd4690b0c8d/events.jsonl 1111 7d6e3938ce16644ab1862784e72c395482c7e1cf30c979a8d2dec5abaf007ee7
```
